const API_BASE_URL = "http://127.0.0.1:8000";

// BACKEND HEALTH CHECK
export async function checkBackendHealth() {
  try {
    const response = await fetch(API_BASE_URL + "/health");

    if (!response.ok) {
      throw new Error("Backend health check failed");
    }

    return await response.json();
  } catch (error) {
    console.error("Backend connection error:", error);
    throw error;
  }
}

// PDF UPLOAD
export async function uploadPDF(file) {
  try {
    const formData = new FormData();
    formData.append("file", file);

    const response = await fetch(API_BASE_URL + "/upload", {
      method: "POST",
      body: formData,
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.detail || "PDF upload failed");
    }

    return data;
  } catch (error) {
    console.error("PDF upload error:", error);
    throw error;
  }
}

// ASK QUESTION
export async function askQuestion(question, filename) {
  try {
    const params = new URLSearchParams();
    params.append("question", question);
    params.append("filename", filename);

    const response = await fetch(
      API_BASE_URL + "/ask?" + params.toString(),
      {
        method: "POST",
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.detail || "Failed to get answer");
    }

    return data;
  } catch (error) {
    console.error("Question error:", error);
    throw error;
  }
}
