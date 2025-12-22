Phishing Detection

This project presents a Phishing Detection System implemented as a Chrome Extension designed to help users determine whether a website is legitimate or malicious. The system combines machine learning and rule-based security techniques to analyze multiple indicators such as website URLs, logos, QR codes, and hidden steganographic data, thereby improving detection accuracy and robustness. The core prediction engine is built using a Random Forest classifier, which evaluates extracted features from URLs and visual elements to classify websites as phishing or legitimate. To strengthen detection, the system integrates blacklist verification for known malicious domains and a steganography-based hash matching mechanism to detect hidden malicious information embedded within images. Additionally, the extension supports QR code analysis, allowing users to scan QR codes and evaluate the embedded URLs using the same multi-layered detection pipeline. The Chrome Extension provides a real-time interface where users can input URLs, analyze web pages, or scan QR codes, after which the system extracts features, performs blacklist checks, verifies steganographic hashes, and generates a final prediction indicating whether the website is safe or phishing.

Key Highlights:

URL-based phishing detection using a Random Forest classifier

Feature extraction including URL structure, domain analysis, HTTPS usage, and suspicious keywords

Logo verification to detect brand impersonation

Blacklist-based domain verification for immediate threat detection

Steganography-based hash extraction and comparison for hidden malicious data

QR code scanning and URL analysis support

Real-time phishing detection through a Chrome Extension interface

Output Classification:

Legitimate Website

Phishing Website

Future Enhancements:

Deep learning models for improved phishing detection accuracy

Real-time and dynamic blacklist updates

Support for additional web browsers

Cloud-based inference for scalability

Advanced logo similarity detection using CNNs

Author:
Divya J
Phishing Detection System using Machine Learning
