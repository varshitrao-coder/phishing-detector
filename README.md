🛡️ Phishing Detection
📌 Overview

This project is a Phishing Detection System implemented as a Chrome Extension that helps users identify whether a website is legitimate or phishing.
The system analyzes URLs, logos, QR codes, and hidden steganographic data, combining machine learning and rule-based techniques to improve detection accuracy.

The core prediction engine is built using a Random Forest classifier, enhanced with blacklist verification and steganography-based hash matching, making the system robust against modern phishing attacks.

🚀 Features

🔍 URL-based phishing detection using Machine Learning

🧠 Random Forest classifier for prediction

🖼️ Logo verification to identify brand impersonation

🚫 Blacklist checking against known malicious domains

🔐 Steganography-based hash matching for hidden malicious data

📷 QR Code scanning support to detect phishing URLs embedded in QR codes

🌐 Chrome Extension interface for real-time analysis

🏗️ System Architecture
Chrome Extension (Frontend)
        |
        v
Feature Extraction
(URL, Logo, QR, Hash)
        |
        v
Machine Learning Model (Random Forest)
        |
        v
Blacklist + Steganography Verification
        |
        v
Prediction Output (Legitimate / Phishing)

🧠 Machine Learning Model

Algorithm Used: Random Forest Classifier

Why Random Forest?

Handles high-dimensional feature sets

Resistant to overfitting

Provides better accuracy for classification problems like phishing detection

Features Used:

URL length and structure

Presence of suspicious keywords

Domain and subdomain analysis

HTTPS usage

Logo similarity indicators

Hash comparison results from steganography

🔐 Steganography Module

The system checks for hidden data embedded inside images using steganographic techniques.

Workflow:

Extract hidden hash from the image

Compare extracted hash with known malicious hashes

If a match is found, the website is flagged as phishing

This helps detect advanced phishing attacks that hide malicious payloads inside images or logos.

📷 QR Code Detection

Scans QR codes embedded in websites or uploaded by users

Extracts the URL from the QR code

Runs the extracted URL through:

Machine Learning classifier

Blacklist verification

Feature-based analysis

🚫 Blacklist Verification

The extension cross-checks URLs against a predefined blacklist of known phishing and malicious domains.
If a match is found, the site is immediately marked as unsafe without ML prediction.

🧩 Chrome Extension
Key Components:

Popup UI: Accepts URL / QR / image input

Background Script: Handles API calls and processing

Content Script: Extracts page-related data (URL, logo)

Backend (ML Model): Processes features and returns prediction

▶️ How It Works

User inputs a URL / scans a QR code / analyzes a website

Features are extracted from the URL and logo

Blacklist is checked

Steganographic hash is verified

Random Forest model predicts legitimacy

Result is displayed to the user

📊 Output

✅ Legitimate Website

⚠️ Phishing Website

📈 Future Enhancements

Deep Learning-based phishing detection

Real-time blacklist updates

Browser support beyond Chrome

Cloud-based inference for scalability

Improved logo similarity detection using CNNs

👨‍💻 Author

[Divya j ]
Phishing Detection System using Machine Learning.
