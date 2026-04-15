import { useState } from "react";

function App() {
  const [url, setUrl] = useState("");
  const [format, setFormat] = useState("2");
  const [language, setLanguage] = useState("English");
  const [result, setResult] = useState("");
  const [loading, setLoading] = useState(false);

  const generate = async () => {
    if (!url.trim()) {
      setResult("Please enter a YouTube URL.");
      return;
    }

    setLoading(true);
    setResult("Generating...");

    try {
      const res = await fetch("http://localhost:5000/summarize", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ url, format, language }),
      });

      const data = await res.json();
      if (!res.ok) {
        setResult(data.error || "Server returned an error.");
      } else {
        setResult(data.summary || "No summary returned.");
      }
    } catch (error) {
      console.error(error);
      setResult("Error connecting to server");
    }

    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-gray-100 flex flex-col items-center p-6">
      <h1 className="text-3xl font-bold mb-6">🎓 StudyTube AI</h1>

      <div className="bg-white p-6 rounded-2xl shadow-md w-full max-w-xl">
        
        <input
          type="text"
          placeholder="Paste YouTube link..."
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          className="w-full p-3 border rounded-lg mb-4"
        />

        <select
          value={format}
          onChange={(e) => setFormat(e.target.value)}
          className="w-full p-3 border rounded-lg mb-4"
        >
          <option value="2">2 Marks</option>
          <option value="5">5 Marks</option>
          <option value="10">10 Marks</option>
          <option value="16">16 Marks</option>
        </select>

        <select
          value={language}
          onChange={(e) => setLanguage(e.target.value)}
          className="w-full p-3 border rounded-lg mb-4"
        >
          <option value="English">English</option>
          <option value="Tamil">Tamil</option>
        </select>

        <button
          onClick={generate}
          className="w-full bg-blue-500 text-white p-3 rounded-lg hover:bg-blue-600 disabled:opacity-60 disabled:cursor-not-allowed"
          disabled={loading || !url.trim()}
        >
          {loading ? "Generating..." : "Generate Answer"}
        </button>

        <div className="mt-6 bg-gray-50 p-4 rounded-lg whitespace-pre-wrap min-h-[200px]">
          {result}
        </div>
      </div>
    </div>
  );
}

export default App;
