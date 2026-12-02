import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { useState, useEffect, useRef } from "react";
import { uploadPDF, askQuestion } from "./api";
import "./App.css";
import reragHero from "./assets/rerag-hero.jpeg";

function App() {
  const [question, setQuestion] = useState("");
  const [documents, setDocuments] = useState([]);
  const [documentFeedback, setDocumentFeedback] = useState("");

  const [chats, setChats] = useState(() => {
    try {
      const savedChats = localStorage.getItem("rerag_chats");
      return savedChats ? JSON.parse(savedChats) : [];
    } catch {
      return [];
    }
  });

  const [activeChatId, setActiveChatId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [isThinking, setIsThinking] = useState(false);

  const messageListRef = useRef(null);
  const documentSectionRef = useRef(null);
  const chatSectionRef = useRef(null);

  const MAX_FILE_SIZE = 100 * 1024 * 1024;
  const MAX_DOCUMENTS = 10;

  // Automatically scroll to the latest message
  useEffect(() => {
    const messageContainer = messageListRef.current;

    if (messageContainer) {
      messageContainer.scrollTop =
        messageContainer.scrollHeight;
    }
  }, [messages, isThinking]);

  // Save chats to Local Storage
  useEffect(() => {
    localStorage.setItem("rerag_chats", JSON.stringify(chats));
  }, [chats]);

  // Navigate to Documents
  function handleGoToDocuments() {
    documentSectionRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "center",
    });
  }

  // Navigate to Chat
  function handleGoToChat() {
    chatSectionRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "center",
    });
  }

  // Start a new chat
  function handleNewChat() {
    setActiveChatId(null);
    setMessages([]);
    setQuestion("");
    handleGoToChat();
  }

  // Delete an individual chat
  function handleDeleteChat(chatId) {
    if (isThinking) return;

    const confirmDelete = window.confirm(
      "Are you sure you want to delete this conversation?"
    );

    if (!confirmDelete) return;

    setChats((previousChats) =>
      previousChats.filter((chat) => chat.id !== chatId)
    );

    if (activeChatId === chatId) {
      setActiveChatId(null);
      setMessages([]);
      setQuestion("");
    }
  }

  // Clear all chats
  function handleClearAllChats() {
    if (isThinking || chats.length === 0) return;

    const confirmClear = window.confirm(
      "Are you sure you want to delete all conversations?"
    );

    if (!confirmClear) return;

    setChats([]);
    setActiveChatId(null);
    setMessages([]);
    setQuestion("");
  }

  // Calculate total document size
  function getTotalDocumentSize(fileList) {
    return fileList.reduce((total, file) => total + file.size, 0);
  }

  // Upload and validate PDF files
  async function handleFileUpload(event) {
    const selectedFiles = Array.from(event.target.files);

    if (selectedFiles.length === 0) return;

    let addedFiles = [];
    let rejectedFiles = [];
    let duplicateFiles = [];

    const updatedDocuments = [...documents];

    selectedFiles.forEach((file) => {
      const isPDF =
        file.type === "application/pdf" ||
        file.name.toLowerCase().endsWith(".pdf");

      if (!isPDF) {
        rejectedFiles.push(`${file.name} (not a PDF)`);
        return;
      }

      if (file.size > MAX_FILE_SIZE) {
        rejectedFiles.push(`${file.name} (exceeds 20 MB)`);
        return;
      }

      const isDuplicate = updatedDocuments.some(
        (existingFile) =>
          existingFile.name === file.name &&
          existingFile.size === file.size
      );

      if (isDuplicate) {
        duplicateFiles.push(file.name);
        return;
      }

      if (updatedDocuments.length >= MAX_DOCUMENTS) {
        rejectedFiles.push(
          `${file.name} (maximum ${MAX_DOCUMENTS} documents reached)`
        );
        return;
      }

      updatedDocuments.push({
        name: file.name,
        size: file.size,
      });

      addedFiles.push(file);
    });

    const uploadedDocuments = [];

    for (const file of addedFiles) {
      try {
        const result = await uploadPDF(file);

        uploadedDocuments.push({
          name: file.name,
          size: file.size,
          filename: result.filename,
        });
      } catch (error) {
        rejectedFiles.push(
          `${file.name} (upload failed: ${error.message})`
        );
      }
    }

    if (uploadedDocuments.length > 0) {
      setDocuments((previousDocuments) => [
        ...previousDocuments,
        ...uploadedDocuments,
      ]);
    }

    const feedbackParts = [];

    if (uploadedDocuments.length > 0) {
      feedbackParts.push(
        `${uploadedDocuments.length} PDF${
          uploadedDocuments.length > 1 ? "s" : ""
        } uploaded and processed successfully`
      );
    }

    if (duplicateFiles.length > 0) {
      feedbackParts.push(
        `${duplicateFiles.length} duplicate file${
          duplicateFiles.length > 1 ? "s" : ""
        } skipped`
      );
    }

    if (rejectedFiles.length > 0) {
      feedbackParts.push(
        `${rejectedFiles.length} file${
          rejectedFiles.length > 1 ? "s" : ""
        } rejected`
      );
    }

    setDocumentFeedback(feedbackParts.join(" • "));
    event.target.value = "";
  }

  // Remove an individual document
  function handleRemoveDocument(indexToRemove) {
    const removedDocument = documents[indexToRemove];

    setDocuments((previousDocuments) =>
      previousDocuments.filter(
        (_, index) => index !== indexToRemove
      )
    );

    setDocumentFeedback(
      `${removedDocument.name} removed successfully`
    );
  }

  // Clear all documents
  function handleClearAllDocuments() {
    if (documents.length === 0) return;

    const confirmClear = window.confirm(
      "Are you sure you want to remove all uploaded documents?"
    );

    if (!confirmClear) return;

    setDocuments([]);
    setDocumentFeedback("All documents have been removed.");
  }

  // Format file size
  function formatFileSize(bytes) {
    if (bytes < 1024) return `${bytes} B`;

    if (bytes < 1024 * 1024) {
      return `${(bytes / 1024).toFixed(1)} KB`;
    }

    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }

  // Format message timestamps
  function formatMessageTime(timestamp) {
    if (!timestamp) return "";

    return new Date(timestamp).toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });
  }

  // Send a message
  async function handleSendMessage() {
    const trimmedQuestion = question.trim();

    if (!trimmedQuestion || isThinking) return;

    if (documents.length === 0) {
      alert("Please upload a PDF before asking a question.");
      return;
    }

    // Select the first uploaded document
    const selectedDocument = documents.find((doc) => doc.filename);

    if (!selectedDocument) {
      alert("The uploaded document is not connected to the backend.");
      return;
    }

    const userMessage = {
      role: "user",
      content: trimmedQuestion,
      timestamp: Date.now(),
    };

    const updatedMessages = [...messages, userMessage];

    let chatId = activeChatId;

    // Create a new conversation
    if (chatId === null) {
      chatId = Date.now();

      const newChat = {
        id: chatId,
        title:
          trimmedQuestion.length > 35
            ? trimmedQuestion.slice(0, 35) + "..."
            : trimmedQuestion,
        messages: updatedMessages,
      };

      setChats((previousChats) => [
        newChat,
        ...previousChats,
      ]);

      setActiveChatId(chatId);
    } else {
      // Update existing conversation
      setChats((previousChats) =>
        previousChats.map((chat) =>
          chat.id === chatId
            ? {
                ...chat,
                messages: updatedMessages,
              }
            : chat
        )
      );
    }

    setMessages(updatedMessages);
    setQuestion("");
    setIsThinking(true);

    try {
      // Send question to the backend
      const result = await askQuestion(
        trimmedQuestion,
        selectedDocument.filename
      );

      const assistantMessage = {
        role: "assistant",
        content:
          typeof result === "string"
            ? result
            : result.answer || JSON.stringify(result),
        timestamp: Date.now(),
      };

      const finalMessages = [
        ...updatedMessages,
        assistantMessage,
      ];

      setMessages(finalMessages);

      setChats((previousChats) =>
        previousChats.map((chat) =>
          chat.id === chatId
            ? {
                ...chat,
                messages: finalMessages,
              }
            : chat
        )
      );
    } catch (error) {
      const assistantMessage = {
        role: "assistant",
        content: `Sorry, something went wrong while getting the answer from the backend. ${error.message}`,
        timestamp: Date.now(),
      };

      const finalMessages = [
        ...updatedMessages,
        assistantMessage,
      ];

      setMessages(finalMessages);

      setChats((previousChats) =>
        previousChats.map((chat) =>
          chat.id === chatId
            ? {
                ...chat,
                messages: finalMessages,
              }
            : chat
        )
      );
    } finally {
      setIsThinking(false);
    }
  }

  // Open an old conversation
  function handleOpenChat(chat) {
    if (isThinking) return;

    setActiveChatId(chat.id);
    setMessages(chat.messages);
    setQuestion("");

    handleGoToChat();
  }

  // Keyboard controls
  function handleKeyDown(event) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      handleSendMessage();
    }
  }

  return (
    <div className="app">

      {/* Sidebar */}
      <aside className="sidebar">

        <div className="brand">
          <div className="brand-icon">
          <img src={reragHero} alt="ReRAG" />
          </div>
          <span>ReRAG</span>
        </div>

        <button
          className="new-chat"
          onClick={handleNewChat}
        >
          + New Chat
        </button>

        <div className="sidebar-section">

          <p className="section-label">WORKSPACE</p>

          <button
            className="sidebar-item"
            onClick={handleGoToDocuments}
          >
            📄 Documents
          </button>

          <button
            className="sidebar-item"
            onClick={handleGoToChat}
          >
            💬 Chat History
          </button>

        </div>

        {/* Chat History */}
        <div className="chat-history">

          <div className="history-heading">

            <p className="section-label">
              RECENT CHATS
            </p>

            {chats.length > 0 && (
              <button
                className="clear-all-chats"
                onClick={handleClearAllChats}
                disabled={isThinking}
                title="Delete all conversations"
              >
                Clear All
              </button>
            )}

          </div>

          {chats.length === 0 ? (
            <p className="empty-history">
              No conversations yet
            </p>
          ) : (
            chats.map((chat) => (
              <div
                className={`history-row ${
                  activeChatId === chat.id
                    ? "active"
                    : ""
                }`}
                key={chat.id}
              >

                <button
                  className="history-item"
                  onClick={() => handleOpenChat(chat)}
                  disabled={isThinking}
                >
                  💬 {chat.title}
                </button>

                <button
                  className="delete-chat"
                  onClick={() => handleDeleteChat(chat.id)}
                  disabled={isThinking}
                  title="Delete conversation"
                >
                  ×
                </button>

              </div>
            ))
          )}

        </div>

        {/* Sidebar Profile */}
        <div className="sidebar-bottom">

          <div className="profile">

            <div className="avatar">D</div>

            <div>
              <strong>Student Workspace</strong>
              <small>AI Document Assistant</small>
            </div>

          </div>

        </div>

      </aside>

      {/* Main Workspace */}
      <main className="main-content">

        <header className="topbar">

          <div>
            <span className="breadcrumb">
              Workspace /
            </span>

            <strong>
              {activeChatId
                ? "Active Conversation"
                : "New Conversation"}
            </strong>
          </div>

          <div className="status">
            <span className="status-dot"></span>
            {isThinking ? "Processing" : "Ready"}
          </div>

        </header>

        <section className="workspace">

          {/* Welcome / Hero Section */}
          <div className="welcome hero-section">
            <div className="hero-visual">
              <img src={reragHero} alt="ReRAG retrieval and refinement workflow" />
            </div>

            <div className="hero-content">
              <div className="hero-eyebrow">
                <span className="hero-eyebrow-dot"></span>
                RETRIEVAL ENHANCED RAG
              </div>

              <h1>
                Welcome to <span>ReRAG</span>
              </h1>

              <p>
                Your intelligent research assistant with a self-evaluating
                retrieval pipeline. Upload documents, ask questions, and get
                answers grounded in relevant context.
              </p>

              <div className="hero-features">
                <div><span className="feature-check">✓</span> Retrieve relevant information</div>
                <div><span className="feature-check">✓</span> Evaluate and refine the context</div>
                <div><span className="feature-check">✓</span> Generate grounded answers</div>
              </div>
            </div>
          </div>

          {/* PDF Upload Area */}
          <div
            className="upload-card"
            ref={documentSectionRef}
          >

            <div className="upload-panel">
              <div className="upload-panel-main">
                <div className="upload-icon">↑</div>
                <h2>Upload your documents</h2>
                <p>Add PDFs and let ReRAG help you understand their content.</p>

                

                <label className="upload-button">
                  Choose PDF
                  <input
                    type="file"
                    accept=".pdf,application/pdf"
                    multiple
                    hidden
                    onChange={handleFileUpload}
                  />
                </label>
              </div>

              <div className="upload-side-note">
                <div><span className="upload-note-icon">▣</span> PDF files only</div>
                <div><span className="upload-note-icon">↗</span> Up to 100 MB per file</div>
                <div><span className="upload-note-icon">＋</span> Up to 10 documents</div>
              </div>
            </div>

            {/* Upload Feedback */}
            {documentFeedback && (
              <div className="document-feedback">
                {documentFeedback}
              </div>
            )}

            {/* Document Management */}
            <div className="document-management">

              <div className="document-list-header">

                <div>
                  <h3>
                    Your Documents
                  </h3>

                  <p>
                    {documents.length} of {MAX_DOCUMENTS} documents
                  </p>
                </div>

                {documents.length > 0 && (
                  <button
                    className="clear-documents"
                    onClick={handleClearAllDocuments}
                  >
                    Clear All
                  </button>
                )}

              </div>

              {/* Document Storage Overview */}
              {documents.length > 0 && (
                <div className="document-storage-summary">

                  <div className="storage-stat">
                    <span className="storage-label">
                      Total files
                    </span>

                    <strong>
                      {documents.length}
                    </strong>
                  </div>

                  <div className="storage-stat">
                    <span className="storage-label">
                      Total size
                    </span>

                    <strong>
                      {formatFileSize(
                        getTotalDocumentSize(documents)
                      )}
                    </strong>
                  </div>

                </div>
              )}

              {/* Empty State */}
              {documents.length === 0 ? (
                <div className="document-empty-state">

                  <div className="empty-document-icon">
                    📄
                  </div>

                  <strong>No documents uploaded</strong>

                  <p>
                    Your uploaded PDFs will appear here.
                  </p>

                </div>
              ) : (

                <div className="document-list">

                  {documents.map((doc, index) => (

                    <div
                      className="document-item"
                      key={`${doc.name}-${doc.size}-${index}`}
                    >

                      <div className="document-info">

                        <div className="pdf-icon">
                          PDF
                        </div>

                        <div className="document-details">

                          <strong title={doc.name}>
                            {doc.name}
                          </strong>

                          <small>
                            {formatFileSize(doc.size)}
                          </small>

                        </div>

                      </div>

                      <div className="document-status">
                        <span className="document-status-dot"></span>
                        Added
                      </div>

                      <button
                        className="remove-document"
                        onClick={() =>
                          handleRemoveDocument(index)
                        }
                        title="Remove document"
                      >
                        ×
                      </button>

                    </div>

                  ))}

                </div>

              )}

            </div>

          </div>

          {/* Chat Area */}
          <div
            className="chat-card"
            ref={chatSectionRef}
          >

            {/* Chat Heading */}
            <div className="chat-heading">

              <div>
                <h2>Ask your documents</h2>

                <p>
                  Start by asking a question about your
                  uploaded files.
                </p>
              </div>

            </div>

            {/* Conversation */}
            <div
              className="message-list"
              ref={messageListRef}
            >

              {messages.map((message, index) => (

                <div
                  className={`message ${message.role}`}
                  key={index}
                >

                  <div className="message-label">
                    {message.role === "user"
                      ? "You"
                      : "ReRAG"}
                  </div>

                  <div className="message-bubble markdown-content">
                  <ReactMarkdown remarkPlugins={[remarkGfm]}>
                  {message.content}
                  </ReactMarkdown>
                  </div>

                  <div
                    className="message-time"
                    style={{
                      fontSize: "11px",
                      opacity: 0.65,
                      marginTop: "6px",
                      textAlign:
                        message.role === "user"
                          ? "right"
                          : "left",
                    }}
                  >
                    {formatMessageTime(message.timestamp)}
                  </div>

                </div>

              ))}

              {/* Loading */}
              {isThinking && (

                <div className="thinking-indicator">
                  <span className="thinking-dot"></span>
                  ReRAG is thinking...
                </div>

              )}

            </div>

            {/* Chat Input */}
            <div className="input-area">

              <textarea
                placeholder="Ask anything about your documents..."
                value={question}
                onChange={(event) =>
                  setQuestion(event.target.value)
                }
                onKeyDown={handleKeyDown}
                rows={2}
              />

              <button
                className="send-button"
                onClick={handleSendMessage}
                disabled={isThinking || !question.trim()}
              >
                ↑
              </button>

            </div>

            <div className="input-footer">
              Enter to send • Shift + Enter for a new line
            </div>

          </div>

        </section>

      </main>

    </div>
  );
}

export default App;











