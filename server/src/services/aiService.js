const redis = require('../config/redis');
const { queryRAG } = require('./ragService');

const CHAT_HISTORY_TTL = 86400; // 24 hours
const MODEL = 'gpt-3.5-turbo';

/**
 * Get chat history from Redis
 */
async function getChatHistory(chatId) {
  try {
    const history = await redis.get(`chat:${chatId}`);
    return history ? JSON.parse(history) : [];
  } catch (error) {
    console.error('[AI Service] Error getting chat history:', error);
    return [];
  }
}

/**
 * Save chat history to Redis
 */
async function saveChatHistory(chatId, history) {
  try {
    await redis.setex(
      `chat:${chatId}`,
      CHAT_HISTORY_TTL,
      JSON.stringify(history)
    );
  } catch (error) {
    console.error('[AI Service] Error saving chat history:', error);
  }
}

/**
 * Get market context from RAG
 */
async function getMarketContext(query) {
  try {
    const ragResult = await queryRAG(query);
    return ragResult?.answer || '';
  } catch (error) {
    console.error('[AI Service] Error getting market context:', error);
    return '';
  }
}

/**
 * Generate AI response with streaming
 */
async function* generateChatResponse(message, chatId, userId) {
  try {
    // Get chat history
    const history = await getChatHistory(chatId);

    // Get market context from RAG
    const marketContext = await getMarketContext(message);

    // Build OpenAI request
    const systemPrompt = `You are a knowledgeable stock market advisor and financial expert. 
      You provide accurate, unbiased advice about stocks, ETFs, cryptocurrencies, and market trends.
      
      Market Context: ${marketContext}
      
      Guidelines:
      - Be specific and data-driven
      - Always mention risks
      - Suggest diversification
      - Never guarantee returns
      - Consider user's risk tolerance
      - Use simple language`;

    const messages = [
      { role: 'system', content: systemPrompt },
      ...history,
      { role: 'user', content: message },
    ];

    // Call OpenAI API with streaming
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
      },
      body: JSON.stringify({
        model: MODEL,
        messages,
        temperature: 0.7,
        stream: true,
      }),
    });

    if (!response.ok) {
      throw new Error(`OpenAI API error: ${response.statusText}`);
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let fullResponse = '';

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      const chunk = decoder.decode(value);
      const lines = chunk.split('\n');

      for (const line of lines) {
        if (line.startsWith('data: ')) {
          const data = line.slice(6);
          if (data === '[DONE]') break;

          try {
            const json = JSON.parse(data);
            const content = json.choices?.[0]?.delta?.content || '';
            if (content) {
              fullResponse += content;
              yield content;
            }
          } catch (e) {
            // Skip invalid JSON
          }
        }
      }
    }

    // Update chat history
    history.push({ role: 'user', content: message });
    history.push({ role: 'assistant', content: fullResponse });
    await saveChatHistory(chatId, history);
  } catch (error) {
    console.error('[AI Service] Error generating response:', error);
    throw error;
  }
}

/**
 * Clear chat history
 */
async function clearChatHistory(chatId) {
  try {
    await redis.del(`chat:${chatId}`);
  } catch (error) {
    console.error('[AI Service] Error clearing chat history:', error);
  }
}

module.exports = {
  getChatHistory,
  saveChatHistory,
  generateChatResponse,
  clearChatHistory,
  getMarketContext,
};