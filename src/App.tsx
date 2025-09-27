import React, { useState, useRef, useEffect } from 'react';
import { ChatOpenAI } from '@langchain/openai';
import { HumanMessage, AIMessage, SystemMessage } from '@langchain/core/messages';
import { tools } from './tools';
import './App.css';

interface Message {
  id: string;
  type: 'human' | 'ai';
  content: string;
  toolCalls?: any[];
  toolResults?: any[];
}

interface ToolCall {
  id: string;
  name: string;
  args: any;
  status: 'building' | 'calling' | 'completed';
}

function App() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [darkMode, setDarkMode] = useState(true);
  const [apiKey, setApiKey] = useState('');
  const [showApiKeyInput, setShowApiKeyInput] = useState(true);
  const [currentToolCalls, setCurrentToolCalls] = useState<ToolCall[]>([]);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, currentToolCalls]);

  const handleApiKeySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (apiKey.trim()) {
      setShowApiKeyInput(false);
    }
  };

  const sendMessage = async () => {
    if (!input.trim() || isLoading || !apiKey) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      type: 'human',
      content: input,
    };

    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);
    setCurrentToolCalls([]);

    try {
      const llm = new ChatOpenAI({
        openAIApiKey: apiKey,
        modelName: 'gpt-4',
        temperature: 0.7,
        streaming: true,
      });

      const llmWithTools = llm.bindTools(tools);
      
      // Convert messages to LangChain format with system message
      const chatHistory = [
        new SystemMessage(`You are a helpful assistant with access to tools. You have two tools available:
1. get_temperature: Gets the current temperature in Berlin, Germany
2. show_alert: Shows a JavaScript alert popup in the user's browser

When a user asks you to show an alert, display a message, or create a popup, use the show_alert tool.
When a user asks about weather or temperature in Berlin, use the get_temperature tool.
You can use multiple tools in sequence if needed.`)
      ];
      
      // Add conversation history
      chatHistory.push(...messages.map(msg => 
        msg.type === 'human' 
          ? new HumanMessage(msg.content)
          : new AIMessage(msg.content)
      ));
      
      chatHistory.push(new HumanMessage(input));

      let aiResponse = '';
      let toolCalls: any[] = [];
      let toolResults: any[] = [];

      const stream = await llmWithTools.stream(chatHistory);

      for await (const chunk of stream) {
        if (chunk.content) {
          aiResponse += chunk.content;
          // Update the AI message in real-time
          setMessages(prev => {
            const newMessages = [...prev];
            const lastMessage = newMessages[newMessages.length - 1];
            if (lastMessage && lastMessage.type === 'ai') {
              lastMessage.content = aiResponse;
            } else {
              newMessages.push({
                id: (Date.now() + 1).toString(),
                type: 'ai',
                content: aiResponse,
                toolCalls: [],
                toolResults: []
              });
            }
            return newMessages;
          });
        }

        if (chunk.tool_calls && chunk.tool_calls.length > 0) {
          for (const toolCall of chunk.tool_calls) {
            if (!toolCalls.find(tc => tc.id === toolCall.id)) {
              toolCalls.push(toolCall);
              
              // Add to current tool calls for debugging display
              setCurrentToolCalls(prev => [...prev, {
                id: toolCall.id,
                name: toolCall.name,
                args: toolCall.args,
                status: 'building'
              }]);
            }
          }
        }
      }

      // Execute tool calls if any
      if (toolCalls.length > 0) {
        for (const toolCall of toolCalls) {
          // Update status to calling
          setCurrentToolCalls(prev => 
            prev.map(tc => tc.id === toolCall.id ? { ...tc, status: 'calling' } : tc)
          );

          const tool = tools.find(t => t.name === toolCall.name);
          if (tool) {
            try {
              const result = await tool.invoke(toolCall.args);
              toolResults.push({
                tool_call_id: toolCall.id,
                content: result
              });

              // Update status to completed
              setCurrentToolCalls(prev => 
                prev.map(tc => tc.id === toolCall.id ? { ...tc, status: 'completed' } : tc)
              );
            } catch (error) {
              toolResults.push({
                tool_call_id: toolCall.id,
                content: `Error: ${(error as Error).message}`
              });
            }
          }
        }

        // Add the tool call message (without follow-up response)
        const toolCallMessage: Message = {
          id: (Date.now() + 1).toString(),
          type: 'ai',
          content: '', // No content, just tool calls
          toolCalls,
          toolResults
        };

        setMessages(prev => [...prev, toolCallMessage]);

        // Create a simple follow-up prompt with tool results
        const toolResultsText = toolResults.map(result => 
          `Tool result: ${result.content}`
        ).join('\n');

        const followUpPrompt = `Based on the tool results:\n${toolResultsText}\n\nPlease provide a summary or response to the user.`;

        let followUpResponse = '';
        const followUpStream = await llm.stream([
          ...chatHistory,
          new HumanMessage(followUpPrompt)
        ]);

        for await (const chunk of followUpStream) {
          if (chunk.content) {
            followUpResponse += chunk.content;
          }
        }

        // Add separate AI message with the follow-up response
        const followUpMessage: Message = {
          id: (Date.now() + 2).toString(),
          type: 'ai',
          content: followUpResponse
        };

        setMessages(prev => [...prev, followUpMessage]);
      }

    } catch (error) {
      console.error('Error:', error);
      const errorMessage: Message = {
        id: (Date.now() + 3).toString(),
        type: 'ai',
        content: `Error: ${(error as Error).message}`,
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
      setCurrentToolCalls([]);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  if (showApiKeyInput) {
    return (
      <div className={`app ${darkMode ? 'dark' : 'light'}`}>
        <div className="api-key-container">
          <h1>LangChain Tool Calling Demo</h1>
          <form onSubmit={handleApiKeySubmit} className="api-key-form">
            <input
              type="password"
              placeholder="Enter your OpenAI API key"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              className="api-key-input"
            />
            <button type="submit" className="api-key-submit">
              Start Chat
            </button>
          </form>
          <p className="api-key-note">
            Your API key is stored locally and never sent to our servers.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className={`app ${darkMode ? 'dark' : 'light'}`}>
      <header className="header">
        <h1>LangChain Tool Calling Demo</h1>
        <button 
          onClick={() => setDarkMode(!darkMode)}
          className="theme-toggle"
        >
          {darkMode ? '☀️' : '🌙'}
        </button>
      </header>

      <div className="chat-container">
        <div className="messages">
          {messages.map((message) => (
            <div key={message.id} className={`message ${message.type}`}>
              <div className="message-content">
                {message.content}
              </div>
              
              {message.toolCalls && message.toolCalls.length > 0 && (
                <div className="tool-calls-debug">
                  <h4>🔧 Tool Calls:</h4>
                  {message.toolCalls.map((toolCall, index) => (
                    <div key={index} className="tool-call">
                      <strong>{toolCall.name}</strong>
                      <pre>{JSON.stringify(toolCall.args, null, 2)}</pre>
                    </div>
                  ))}
                </div>
              )}

              {message.toolResults && message.toolResults.length > 0 && (
                <div className="tool-results-debug">
                  <h4>📊 Tool Results:</h4>
                  {message.toolResults.map((result, index) => (
                    <div key={index} className="tool-result">
                      <pre>{result.content}</pre>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}

          {currentToolCalls.length > 0 && (
            <div className="current-tool-calls">
              <h4>🔄 Current Tool Calls:</h4>
              {currentToolCalls.map((toolCall) => (
                <div key={toolCall.id} className={`tool-call-status ${toolCall.status}`}>
                  <span className="tool-name">{toolCall.name}</span>
                  <span className="tool-status">
                    {toolCall.status === 'building' && '🔨 Building...'}
                    {toolCall.status === 'calling' && '⚡ Calling...'}
                    {toolCall.status === 'completed' && '✅ Completed'}
                  </span>
                  <pre className="tool-args">{JSON.stringify(toolCall.args, null, 2)}</pre>
                </div>
              ))}
            </div>
          )}

          {isLoading && (
            <div className="message ai">
              <div className="message-content typing">
                <span></span>
                <span></span>
                <span></span>
              </div>
            </div>
          )}
          
          <div ref={messagesEndRef} />
        </div>

        <div className="input-container">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder="Ask me to get the temperature in Berlin or show an alert..."
            className="message-input"
            rows={3}
            disabled={isLoading}
          />
          <button 
            onClick={sendMessage}
            disabled={isLoading || !input.trim()}
            className="send-button"
          >
            Send
          </button>
        </div>
      </div>
    </div>
  );
}

export default App;