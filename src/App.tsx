import React, { useState, useRef } from "react";
import * as signalR from "@microsoft/signalr";
import axios from "axios";

const App: React.FC = () => {
  // SignalR states
  const [bgColor, setBgColor] = useState<string>("body");
  const [message, setMessage] = useState<string>("");
  const connectionRef = useRef<signalR.HubConnection | null>(null);
  const [connected, setConnected] = useState<boolean>(false);

  // File upload states
  const [file, setFile] = useState<File | null>(null);
  const [progress, setProgress] = useState<number>(0);
  const [status, setStatus] = useState<string | null>(null);

  // SignalR functions
  const connectToSignalR = async (): Promise<void> => {
    const connection = new signalR.HubConnectionBuilder()
      .withUrl("http://localhost:5201/hub/message") // The HTTP Address
      .withAutomaticReconnect()
      .build();

    // Handle color picker
    connection.on("ChangeBackground", (color: string) => {
      setBgColor(color);
    });

    try {
      await connection.start();
      connectionRef.current = connection;
      setConnected(true);
    } catch (error) {
      console.error("Failed to connect to SignalR:", error);
    }
  };

  const sendMessage = async (): Promise<void> => {
    if (connectionRef.current) {
      try {
        await connectionRef.current.invoke("SendMessageToServer", message);
        setMessage("");
        alert("Text Sent");
      } catch (error) {
        console.error("Failed to send message:", error);
      }
    }
  };

  // File upload functions
  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      setFile(selectedFile);
      setStatus(null);
      setProgress(0);
    }
  };

  const handleUpload = async () => {
    if (!file) return;
    const formData = new FormData();
    formData.append("file", file);

    try {
      const res = await axios.post(
        "https://localhost:7015/api/FileUpload",
        formData,
        {
          headers: {
            "Content-Type": "multipart/form-data",
          },
          onUploadProgress: (progressEvent) => {
            const percent = Math.round(
              (progressEvent.loaded * 100) / (progressEvent.total || 1)
            );
            setProgress(percent);
          },
        }
      );
      setStatus("Upload Successful!");
    } catch (error) {
      setStatus("Error");
    }
  };

  return (
    <div
      style={{
        background: bgColor,
        minHeight: "100vh",
        color: "white",
        padding: "2rem",
      }}
    >
      {/* SignalR Section */}
      <div style={{ marginBottom: "2rem" }}>
        <h2>SignalR Connection Test</h2>
        <input
          type="text"
          placeholder="type here"
          value={message}
          onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
            setMessage(e.target.value)
          }
          style={{
            border: "none",
            padding: "0.5rem ",
            marginRight: "1rem",
            outline: "none",
            color: "black",
          }}
        />

        <button onClick={connectToSignalR} disabled={connected}>
          Connect to Server
        </button>
        <button style={{ marginLeft: "20px" }} onClick={sendMessage}>
          Send Text
        </button>
      </div>

      {/* File Upload Section */}
      <div>
        <h2>Upload File</h2>
        <input type="file" onChange={handleFile} />
        {file && (
          <div style={{ marginTop: 10 }}>
            <p>
              <strong>File Name:</strong> {file.name}
            </p>
            <p>
              <strong>File Size:</strong> {(file.size / 1024).toFixed(2)}KB
            </p>
            <p>
              <strong>File Type:</strong> {file.type}
            </p>
            {file.type.startsWith("image/") && (
              <img src={URL.createObjectURL(file)} alt="preview" width={200} />
            )}
          </div>
        )}
        <button onClick={handleUpload} style={{ marginTop: 10 }}>
          Upload
        </button>
        {progress > 0 && progress < 100 && <p>Uploading: {progress}%</p>}
        {status && <p>{status}</p>}
      </div>
    </div>
  );
};

export default App;
