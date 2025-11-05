"use client";

import { useState, useRef, useEffect } from "react";

interface Recording {
  id: string;
  name: string;
  blob: Blob;
  url: string;
  timestamp: Date;
  category: string;
  duration: number;
}

interface VoiceProfile {
  id: string;
  name: string;
  color: string;
  recordingCount: number;
}

export default function Home() {
  const [isRecording, setIsRecording] = useState(false);
  const [recordings, setRecordings] = useState<Recording[]>([]);
  const [voiceProfiles, setVoiceProfiles] = useState<VoiceProfile[]>([]);
  const [recordingTime, setRecordingTime] = useState(0);
  const [selectedProfile, setSelectedProfile] = useState<string>("");
  const [newProfileName, setNewProfileName] = useState("");
  const [showNewProfileInput, setShowNewProfileInput] = useState(false);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const startTimeRef = useRef<number>(0);

  useEffect(() => {
    const savedRecordings = localStorage.getItem("recordings");
    const savedProfiles = localStorage.getItem("voiceProfiles");

    if (savedRecordings) {
      try {
        const parsed = JSON.parse(savedRecordings);
        setRecordings(parsed.map((r: any) => ({
          ...r,
          timestamp: new Date(r.timestamp),
          blob: null,
          url: ""
        })));
      } catch (e) {}
    }

    if (savedProfiles) {
      try {
        setVoiceProfiles(JSON.parse(savedProfiles));
      } catch (e) {}
    }
  }, []);

  const getRandomColor = () => {
    const colors = [
      "#FF6B6B", "#4ECDC4", "#45B7D1", "#FFA07A", "#98D8C8",
      "#F7DC6F", "#BB8FCE", "#85C1E2", "#F8B739", "#52BE80"
    ];
    return colors[Math.floor(Math.random() * colors.length)];
  };

  const createNewProfile = () => {
    if (!newProfileName.trim()) return;

    const newProfile: VoiceProfile = {
      id: Date.now().toString(),
      name: newProfileName.trim(),
      color: getRandomColor(),
      recordingCount: 0
    };

    const updatedProfiles = [...voiceProfiles, newProfile];
    setVoiceProfiles(updatedProfiles);
    localStorage.setItem("voiceProfiles", JSON.stringify(updatedProfiles));
    setSelectedProfile(newProfile.id);
    setNewProfileName("");
    setShowNewProfileInput(false);
  };

  const startRecording = async () => {
    if (!selectedProfile && voiceProfiles.length === 0) {
      alert("Please create a voice profile first!");
      return;
    }

    if (!selectedProfile) {
      alert("Please select a voice profile!");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      chunksRef.current = [];

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) {
          chunksRef.current.push(e.data);
        }
      };

      mediaRecorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: "audio/webm" });
        const url = URL.createObjectURL(blob);
        const duration = Date.now() - startTimeRef.current;

        const profile = voiceProfiles.find(p => p.id === selectedProfile);

        const newRecording: Recording = {
          id: Date.now().toString(),
          name: `Recording ${recordings.length + 1}`,
          blob: blob,
          url: url,
          timestamp: new Date(),
          category: profile?.name || "Unknown",
          duration: Math.floor(duration / 1000)
        };

        const updatedRecordings = [newRecording, ...recordings];
        setRecordings(updatedRecordings);

        const recordingsToSave = updatedRecordings.map(r => ({
          id: r.id,
          name: r.name,
          timestamp: r.timestamp,
          category: r.category,
          duration: r.duration
        }));
        localStorage.setItem("recordings", JSON.stringify(recordingsToSave));

        const updatedProfiles = voiceProfiles.map(p =>
          p.id === selectedProfile
            ? { ...p, recordingCount: p.recordingCount + 1 }
            : p
        );
        setVoiceProfiles(updatedProfiles);
        localStorage.setItem("voiceProfiles", JSON.stringify(updatedProfiles));

        stream.getTracks().forEach(track => track.stop());
      };

      startTimeRef.current = Date.now();
      mediaRecorder.start();
      setIsRecording(true);
      setRecordingTime(0);

      timerRef.current = setInterval(() => {
        setRecordingTime(prev => prev + 1);
      }, 1000);
    } catch (err) {
      console.error("Error accessing microphone:", err);
      alert("Could not access microphone. Please grant permission.");
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    }
  };

  const deleteRecording = (id: string) => {
    const updatedRecordings = recordings.filter(r => r.id !== id);
    setRecordings(updatedRecordings);

    const recordingsToSave = updatedRecordings.map(r => ({
      id: r.id,
      name: r.name,
      timestamp: r.timestamp,
      category: r.category,
      duration: r.duration
    }));
    localStorage.setItem("recordings", JSON.stringify(recordingsToSave));
  };

  const downloadRecording = (recording: Recording) => {
    const a = document.createElement("a");
    a.href = recording.url;
    a.download = `${recording.name}.webm`;
    a.click();
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  const deleteProfile = (id: string) => {
    const updatedProfiles = voiceProfiles.filter(p => p.id !== id);
    setVoiceProfiles(updatedProfiles);
    localStorage.setItem("voiceProfiles", JSON.stringify(updatedProfiles));
    if (selectedProfile === id) {
      setSelectedProfile("");
    }
  };

  return (
    <main className="min-h-screen p-4 md:p-8">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-4xl md:text-5xl font-bold text-white text-center mb-8">
          🎙️ Voice Recorder
        </h1>

        {/* Voice Profiles Section */}
        <div className="bg-white rounded-2xl shadow-2xl p-6 mb-6">
          <h2 className="text-2xl font-bold mb-4 text-gray-800">Voice Profiles</h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-4">
            {voiceProfiles.map(profile => (
              <div
                key={profile.id}
                onClick={() => setSelectedProfile(profile.id)}
                className={`p-4 rounded-xl cursor-pointer transition-all ${
                  selectedProfile === profile.id
                    ? "ring-4 ring-blue-500 scale-105"
                    : "hover:scale-102"
                }`}
                style={{ backgroundColor: profile.color + "20", borderLeft: `4px solid ${profile.color}` }}
              >
                <div className="flex justify-between items-center">
                  <div>
                    <p className="font-bold text-lg">{profile.name}</p>
                    <p className="text-sm text-gray-600">{profile.recordingCount} recordings</p>
                  </div>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      deleteProfile(profile.id);
                    }}
                    className="text-red-500 hover:text-red-700 p-2"
                  >
                    🗑️
                  </button>
                </div>
              </div>
            ))}
          </div>

          {showNewProfileInput ? (
            <div className="flex gap-2">
              <input
                type="text"
                value={newProfileName}
                onChange={(e) => setNewProfileName(e.target.value)}
                placeholder="Enter profile name"
                className="flex-1 px-4 py-2 border-2 border-gray-300 rounded-lg focus:outline-none focus:border-blue-500"
                onKeyPress={(e) => e.key === "Enter" && createNewProfile()}
              />
              <button
                onClick={createNewProfile}
                className="px-6 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 font-semibold"
              >
                ✓
              </button>
              <button
                onClick={() => {
                  setShowNewProfileInput(false);
                  setNewProfileName("");
                }}
                className="px-6 py-2 bg-gray-300 text-gray-700 rounded-lg hover:bg-gray-400 font-semibold"
              >
                ✗
              </button>
            </div>
          ) : (
            <button
              onClick={() => setShowNewProfileInput(true)}
              className="w-full py-3 bg-gradient-to-r from-blue-500 to-purple-500 text-white rounded-lg hover:from-blue-600 hover:to-purple-600 font-semibold text-lg"
            >
              + Add New Profile
            </button>
          )}
        </div>

        {/* Recording Controls */}
        <div className="bg-white rounded-2xl shadow-2xl p-8 mb-6">
          <div className="flex flex-col items-center">
            {isRecording && (
              <div className="text-6xl font-bold text-red-500 mb-4 animate-pulse">
                {formatTime(recordingTime)}
              </div>
            )}

            <button
              onClick={isRecording ? stopRecording : startRecording}
              disabled={!selectedProfile && voiceProfiles.length > 0}
              className={`w-32 h-32 rounded-full text-white text-6xl flex items-center justify-center shadow-lg transition-all transform hover:scale-110 active:scale-95 ${
                isRecording
                  ? "bg-red-500 hover:bg-red-600 animate-pulse"
                  : selectedProfile || voiceProfiles.length === 0
                  ? "bg-gradient-to-r from-blue-500 to-purple-500 hover:from-blue-600 hover:to-purple-600"
                  : "bg-gray-300 cursor-not-allowed"
              }`}
            >
              {isRecording ? "⏹️" : "🎤"}
            </button>

            <p className="mt-4 text-gray-600 text-center">
              {isRecording ? "Recording..." : selectedProfile ? `Recording as: ${voiceProfiles.find(p => p.id === selectedProfile)?.name}` : "Select a profile to start"}
            </p>
          </div>
        </div>

        {/* Recordings List */}
        <div className="bg-white rounded-2xl shadow-2xl p-6">
          <h2 className="text-2xl font-bold mb-4 text-gray-800">
            Recordings ({recordings.length})
          </h2>

          {recordings.length === 0 ? (
            <p className="text-center text-gray-500 py-8">No recordings yet. Start recording!</p>
          ) : (
            <div className="space-y-3">
              {recordings.map(recording => {
                const profile = voiceProfiles.find(p => p.name === recording.category);
                return (
                  <div
                    key={recording.id}
                    className="border-2 border-gray-200 rounded-xl p-4 hover:border-blue-300 transition-all"
                    style={profile ? { borderLeftColor: profile.color, borderLeftWidth: "4px" } : {}}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex-1">
                        <p className="font-bold text-lg">{recording.name}</p>
                        <p className="text-sm text-gray-600">
                          {recording.category} • {recording.duration}s • {recording.timestamp.toLocaleDateString()} {recording.timestamp.toLocaleTimeString()}
                        </p>
                      </div>
                    </div>

                    {recording.url && (
                      <audio controls className="w-full mb-2">
                        <source src={recording.url} type="audio/webm" />
                      </audio>
                    )}

                    <div className="flex gap-2">
                      {recording.url && (
                        <button
                          onClick={() => downloadRecording(recording)}
                          className="flex-1 px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 font-semibold"
                        >
                          📥 Download
                        </button>
                      )}
                      <button
                        onClick={() => deleteRecording(recording.id)}
                        className="px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 font-semibold"
                      >
                        🗑️
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
