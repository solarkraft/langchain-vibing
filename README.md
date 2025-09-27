# LangChain Tool Calling Demo

A simple React application demonstrating LangChain.js tool calling with streaming support. This app showcases how to integrate LLMs with custom tools in a chat interface.

## Features

- 🔧 **Tool Calling**: Demonstrates two custom tools:
  - Weather API tool to get current temperature in Berlin
  - Browser alert tool to display messages
- 💬 **Streaming Chat**: Real-time streaming responses from the LLM
- 🛠️ **Debug Display**: Shows tool calls and results for debugging
- 🌙 **Dark Mode**: Toggle between light and dark themes
- 📱 **Responsive**: Works on desktop and mobile devices

## Tools Available

1. **get_temperature**: Fetches current temperature in Berlin using Open-Meteo API
2. **show_alert**: Displays browser alerts with custom messages

## Getting Started

1. Install dependencies:
   ```bash
   npm install
   ```

2. Start the development server:
   ```bash
   npm run dev
   ```

3. Open your browser and navigate to the provided URL

4. Enter your OpenAI API key when prompted

5. Start chatting! Try these example prompts:
   - "What's the current temperature in Berlin?"
   - "Show me an alert saying 'Hello World'"
   - "Get the temperature in Berlin and then show an alert with that information"

## Example Interactions

The LLM can chain multiple tools together. For example:
- "Get the temperature in Berlin and show an alert with the result"
- "Check Berlin's temperature and if it's above 20°C, show a celebration alert"

## Technical Details

- **Frontend**: React + TypeScript + Vite
- **LLM Integration**: LangChain.js with OpenAI GPT-4
- **Streaming**: Real-time response streaming
- **Tool Execution**: Asynchronous tool calling with status tracking
- **Styling**: CSS custom properties for theming

## Security

Your OpenAI API key is stored locally in the browser and never sent to external servers (except OpenAI's API).