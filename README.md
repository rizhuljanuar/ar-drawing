# AR Drawing — Hand Tracking Canvas

An interactive Augmented Reality drawing application that transforms your webcam into a creative canvas. Using advanced hand tracking technology, you can draw neon glow lines in the air using your index finger.

![AR Drawing Demo](https://img.shields.io/badge/Status-Production%20Ready-brightgreen)
![License](https://img.shields.io/badge/License-MIT-blue)
![Vite](https://img.shields.io/badge/Vite-6.3.0-646CFF)
![MediaPipe](https://img.shields.io/badge/MediaPipe-Hands-FF6F00)

## Features

- **Real-time Hand Tracking**: Powered by Google MediaPipe Hands for accurate finger detection
- **Neon Glow Drawing**: Smooth, glowing lines with professional aesthetic
- **Motion Smoothing**: Advanced interpolation algorithm for fluid, natural strokes
- **Hand Visualization**: Live skeletal overlay showing hand landmarks and connections
- **Responsive Design**: Full-screen canvas that adapts to any window size
- **Performance Optimized**: Single-hand detection for maximum frame rate

## Demo

- Hold **D** key to draw with your index finger
- Press **SPACE** to clear all drawings
- Hand landmarks appear in real-time for visual feedback

## Technology Stack

- **Frontend Framework**: Vite 6.3.0
- **Hand Tracking**: MediaPipe Hands (Google)
- **Camera Utilities**: MediaPipe Camera Utils
- **Rendering**: HTML5 Canvas API
- **Language**: Vanilla JavaScript (ES6+ modules)

## Installation

1. Clone the repository:
```bash
git clone https://github.com/rizhuljanuar/ar-drawing.git
cd ar-drawing
```

2. Install dependencies:
```bash
bun install
```

3. Start the development server:
```bash
bun run dev
```

4. Open your browser and navigate to `http://localhost:5173`

## Build for Production

```bash
bun run build
```

The optimized files will be generated in the `dist/` directory.

## How It Works

### Hand Detection
The application uses MediaPipe Hands to detect 21 hand landmarks in real-time. Specifically, it tracks the index finger tip (landmark #8) as the drawing cursor.

### Motion Smoothing
To prevent jittery lines from raw hand tracking data, the algorithm applies linear interpolation (LERP):
```
smoothPosition = oldPosition + (targetPosition - oldPosition) × smoothingFactor
```

This creates fluid, professional-quality strokes even with natural hand tremors.

### Rendering Pipeline
Each frame follows this sequence:
1. Capture webcam frame
2. Apply dark overlay for contrast
3. Draw hand skeleton visualization
4. Render all stored neon lines with glow effect

## Controls

| Key | Action |
|-----|--------|
| **D** (hold) | Activate drawing mode |
| **SPACE** | Clear all drawings |
| **ESC** | Exit full-screen (if applicable) |

## Browser Requirements

- Modern browser with WebGL support
- Webcam access permission
- Recommended: Chrome 90+, Firefox 88+, Safari 14+

## Visual Design

The application features a professional dark-mode aesthetic:
- **Neon Color**: Golden yellow (#F5D061)
- **Overlay**: Dark semi-transparent layer (85% opacity)
- **Glow Effect**: 15px blur for neon appearance
- **Landmarks**: White dots with subtle connectors

## Performance Considerations

- Single-hand detection limits for optimal FPS
- Camera resolution: 1280×720 (configurable)
- Model complexity: Balanced mode (accuracy vs speed)
- Detection confidence: 70% threshold
- Tracking confidence: 50% threshold

## Project Structure

```
ar-drawing/
├── index.html          # Main HTML structure
├── main.js             # Core application logic
├── style.css           # Styling and animations
├── package.json        # Dependencies and scripts
├── vite.config.js      # Vite configuration
└── README.md           # This file
```

## License

MIT License — feel free to use this project for learning and development.

## Credits

- **Hand Tracking**: [MediaPipe Hands](https://google.github.io/mediapipe/solutions/hands.html) by Google
- **Build Tool**: [Vite](https://vitejs.dev/)
- **Inspiration**: Social media AR drawing trends

## Troubleshooting

**Camera not working?**
- Ensure browser has camera permissions
- Check if another application is using the webcam
- Try refreshing the page

**Hand not detected?**
- Ensure good lighting conditions
- Position hand clearly in front of camera
- Keep hand within frame boundaries

**Laggy performance?**
- Close other browser tabs
- Reduce camera resolution in `main.js`
- Check system resources

## Future Enhancements

Potential features for future versions:
- Multiple color palette options
- Brush size adjustment
- Export drawings as images
- Multi-touch gestures
- Mobile touch support
- Recording and playback

---

**Built with ❤️ using Vite and MediaPipe**
