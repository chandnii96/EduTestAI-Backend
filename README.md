# EduTestAI Backend

AI-Powered Test Generation Platform – Backend Service

## 📌 Overview

EduTestAI is an AI-powered platform that generates customized tests based on subjects, difficulty levels, and question counts. This backend service is responsible for:

* Managing API requests from the frontend.
* Using **Groq API** to generate MCQs.
* Storing and retrieving test data from **MongoDB**.
* Providing endpoints for creating, fetching, and submitting tests.

## 🚀 Features

* **AI Test Generation** using Groq API.
* **MongoDB Database** for storing test data.
* **REST API** endpoints for frontend integration.
* **Node.js + Express.js** server architecture.
* **CORS** enabled for frontend-backend communication.

## 🛠 Tech Stack

* **Runtime**: Node.js
* **Framework**: Express.js
* **AI API**: Groq API
* **Database**: MongoDB (Mongoose ODM)
* **Environment Variables**: dotenv

## ⚙️ Installation & Setup

### 1️⃣ Clone the Repository

```bash
git clone https://github.com/chandnii96/EduTestAI-Backend.git
cd EduTestAI-Backend
```

### 2️⃣ Install Dependencies

```bash
npm install
```

### 3️⃣ Configure Environment Variables

Create a `.env` file in the root directory and add:

```env
PORT=4000
MONGODB_URI=your_mongodb_connection_string
GROQ_API_KEY=your_groq_api_key
```

### 4️⃣ Start the Server

```bash
npm run dev
```

Server runs at: **[http://localhost:5000](http://localhost:5000)**
