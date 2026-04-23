# Paisa Counter 🪙

**Paisa Counter** is a premium, high-performance web application designed to count Indian Rupee (INR) coins from photos using advanced Computer Vision. Built with React and powered by **OpenCV.js**, it provides a real-time, interactive experience for scanning coins on complex backgrounds.

![Paisa Counter Demo](https://img.shields.io/badge/Status-Active-brightgreen)
![Tech Stack](https://img.shields.io/badge/Stack-React%20%7C%20Vite%20%7C%20OpenCV.js-blue)

## ✨ Features

-   **Intelligent INR Detection**: Specialized algorithms tuned for Indian Rupee coins.
-   **OpenCV.js Powered**: All image processing happens locally in your browser—no data ever leaves your device.
-   **Advanced Hough Transform Engine**: Robust circle detection that works even when coins are touching or overlapping.
-   **Real-Time CV Tuning**: Interactive sliders for Sensitivity, Minimum Distance, and Radius allow you to calibrate the AI live for any lighting condition.
-   **Geometric Shape Analysis**: Uses mathematical circularity filtering to ignore complex geometric backgrounds (like checkered tables).
-   **Live Camera Capture**: Access your device's camera directly to snap photos of coins in real-time. Optimized for mobile mobile devices.
-   **Premium Aesthetics**: Sleek dark-mode interface with glassmorphism and dynamic animations. Fully responsive for all screen sizes.

## 🚀 Technical Highlights

-   **Scale-Invariant Processing**: Automatically standardizes image resolution to ensure consistent AI performance across different camera qualities.
-   **Median & Gaussian Filtering**: Sophisticated noise reduction to ignore coin engravings and table textures.
-   **Dynamic Canvas Rendering**: Real-time visualization of detected coins with highlighted centers and radii.

## 🛠️ Tech Stack

-   **Frontend**: React 18, TypeScript, Vite
-   **Computer Vision**: OpenCV.js (v4.8.0)
-   **Icons**: Lucide React
-   **Styling**: Vanilla CSS3 with Modern Design Tokens

## 🏁 Getting Started

### Prerequisites

-   [Node.js](https://nodejs.org/) (v16 or higher)
-   npm or yarn

### Installation

1.  Clone the repository:
    ```bash
    git clone <repository-url>
    cd howmany
    ```

2.  Install dependencies:
    ```bash
    npm install
    ```

3.  Run the development server:
    ```bash
    npm run dev
    ```

4.  Open your browser and navigate to `http://localhost:5173`.

## 📖 How to Use

1.  **Upload**: Select or drag-and-drop a photo of your coins (ensure they are all of the same denomination).
2.  **Calibrate**: Use the sliders on the right to align the blue circles with your coins.
    -   *Sensitivity*: Adjust if coins are missed or background noise is detected.
    -   *Min Distance*: Reduce if touching coins are being ignored.
3.  **Result**: View the instant count and total value calculation in Indian Rupees.

---

Built with ❤️ by Paisa Counter Team
