import { DynamicStructuredTool } from "@langchain/core/tools";
import { z } from "zod";

// Tool to get current temperature in Berlin
export const getTemperatureTool = new DynamicStructuredTool({
  name: "get_temperature",
  description: "Get the current temperature in Berlin, Germany",
  schema: z.object({}),
  func: async () => {
    try {
      // Using a free weather API (OpenWeatherMap alternative)
      const response = await fetch(
        'https://api.open-meteo.com/v1/forecast?latitude=52.52&longitude=13.41&current_weather=true&temperature_unit=celsius'
      );
      const data = await response.json();
      
      if (data.current_weather) {
        const temp = data.current_weather.temperature;
        return `The current temperature in Berlin is ${temp}°C`;
      } else {
        return "Unable to fetch temperature data for Berlin";
      }
    } catch (error) {
      return "Error fetching weather data: " + (error as Error).message;
    }
  },
});

// Tool to display browser alert
export const showAlertTool = new DynamicStructuredTool({
  name: "show_alert",
  description: "Show a JavaScript alert popup dialog box in the user's browser with a custom message. This is a browser alert() function that displays a modal dialog.",
  schema: z.object({
    message: z.string().describe("The text message to show in the browser alert popup dialog"),
  }),
  func: async ({ message }) => {
    // Show browser alert
    alert(message);
    return `Browser alert popup displayed successfully with message: "${message}"`;
  },
});

export const tools = [getTemperatureTool, showAlertTool];