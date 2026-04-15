const express = require("express");
const cors = require("cors");
const axios = require("axios");
const cheerio = require("cheerio");
require("dotenv").config();

const app = express();
app.use(cors());
app.use(express.json());

const PORT = 5000;

// Extract video ID from a YouTube URL
function getVideoId(url) {
  if (!url) return null;
  const patterns = [
    /(?:youtu\.be\/)([^?&\/]+)/,
    /(?:youtube\.com\/watch\?v=)([^&]+)/,
    /(?:youtube\.com\/embed\/)([^?&\/]+)/,
    /(?:youtube\.com\/v\/)([^?&\/]+)/,
  ];

  for (const pattern of patterns) {
    const match = url.match(pattern);
    if (match) return match[1];
  }
  return null;
}

// Custom function to fetch YouTube transcript
async function fetchTranscript(videoId) {
  const url = `https://www.youtube.com/watch?v=${videoId}`;
  
  const response = await axios.get(url, {
    headers: {
      "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36"
    }
  });

  const html = response.data;
  
  // Try to find transcript data in the HTML
  const patterns = [
    /"captions":\s*({.*?})/,
    /"playerResponse":\s*({.*?})/
  ];

  for (const pattern of patterns) {
    const match = html.match(pattern);
    if (match) {
      try {
        const data = JSON.parse(match[1]);
        if (data.captions && data.captions.playerCaptionsTracklistRenderer) {
          const tracklist = data.captions.playerCaptionsTracklistRenderer.captionTracks;
          if (tracklist && tracklist.length > 0) {
            const transcriptUrl = tracklist[0].baseUrl;
            const transcriptResponse = await axios.get(transcriptUrl);
            const transcriptData = transcriptResponse.data;
            
            if (transcriptData.events) {
              return transcriptData.events
                .filter(event => event.segs)
                .map(event => event.segs.map(seg => seg.utf8).join(" "))
                .join(" ");
            }
          }
        }
      } catch (e) {
        // Continue to next pattern
      }
    }
  }

  // Fallback: Try oEmbed API
  try {
    const oembedUrl = `https://www.youtube.com/oembed?url=${url}&format=json`;
    const oembedResponse = await axios.get(oembedUrl);
    
    // If we got here, return a message that transcript is not available
    return "Video found but transcript is not available. Please use a video that has closed captions enabled.";
  } catch (e) {
    throw new Error("Could not fetch transcript. Make sure the video has closed captions enabled.");
  }
}

// API route
app.post("/summarize", async (req, res) => {
  try {
    const { url, format, language = "English" } = req.body;

    const videoId = getVideoId(url);
    if (!videoId) {
      return res.status(400).json({ error: "Invalid YouTube URL" });
    }

    // Fetch transcript using custom function
    const text = await fetchTranscript(videoId);

    const prompt = `Summarize this YouTube content in very simple ${language}.\n\nFormat it for a ${format} mark exam answer.\n\nUse:\n- Headings\n- Bullet points\n- Easy explanation\n\nContent:\n${text}`;

    let summary;

    // Try Gemini API first (free tier available)
    if (process.env.GEMINI_API_KEY) {
      try {
        const geminiResponse = await axios.post(
          `https://generativelanguage.googleapis.com/v1/models/gemini-1.5-flash:generateContent?key=${process.env.GEMINI_API_KEY}`,
          {
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: {
              temperature: 0.7,
              maxOutputTokens: 2048,
            }
          }
        );
        summary = geminiResponse.data.candidates?.[0]?.content?.parts?.[0]?.text;
        if (summary) {
          return res.json({ summary, source: "Gemini (Free)" });
        }
      } catch (geminiError) {
        console.error("Gemini error:", geminiError.message);
      }
    }

    // Fallback to OpenAI if API key exists
    if (process.env.OPENAI_API_KEY) {
      const response = await axios.post(
        "https://api.openai.com/v1/chat/completions",
        {
          model: "gpt-3.5-turbo",
          messages: [{ role: "user", content: prompt }],
        },
        {
          headers: {
            Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
            "Content-Type": "application/json",
          },
        }
      );
      summary = response.data.choices[0]?.message?.content;
      return res.json({ summary: summary || "No summary returned.", source: "OpenAI" });
    }

    // No API key available
    return res.status(500).json({ 
      error: "No API key configured. Add GEMINI_API_KEY or OPENAI_API_KEY to .env file. Gemini has a free tier!",
      hint: "Get free Gemini key at https://aistudio.google.com/app/apikey"
    });

  } catch (error) {
    console.error("Summarize error:", error.response?.data || error.message);
    const errorMessage = error.response?.data?.error?.message || error.message || "Something went wrong while summarizing.";
    res.status(500).json({ error: errorMessage });
  }
});

// Start server
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});