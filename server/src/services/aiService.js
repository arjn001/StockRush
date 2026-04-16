const { ChatOpenAI } = require('langchain/chat_models/openai');
const { HumanMessage, SystemMessage } = require('langchain/schema');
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
async function generateChatResponse(message, chatId, userId) {
  try {
    // Get chat history
    const history = await getChatHistory(chatId);

    // Get market context from RAG
    const marketContext = await getMarketContext(message);

    // Initialize LLM
    const llm = new ChatOpenAI({
      modelName: MODEL,
      temperature: 0.7,
      streaming: true,
      openAIApiKey: process.env.OPENAI_API_KEY,
    });

    // Build messages with system prompt
    const systemPrompt = new SystemMessage(
      `You are a knowledgeable stock market advisor and financial expert. 
      You provide accurate, unbiased advice about stocks, ETFs, cryptocurrencies, and market trends.
      
      Market Context: ${marketContext}
      
      Guidelines:
      - Be specific and data-driven
      - Always mention risks
      - Suggest diversification
      - Never guarantee returns
      - Consider user's risk tolerance
      - Use simple language`
    );

    const messages = [
      systemPrompt,
      ...history.map((msg) =>
        msg.role === 'user'
          ? new HumanMessage(msg.content)
          : new SystemMessage(msg.content)
      ),
      new HumanMessage(message),
    ];

    // Generate response with streaming
    let fullResponse = '';
    const stream = await llm.call(messages);

    // Collect response
    for await (const chunk of stream) {
      fullResponse += chunk.content;
      yield chunk.content; // Yield for streaming
    }

    // Update chat history
    history.push({ role: 'user', content: message });
    history.push({ role: 'assistant', content: fullResponse });
    await saveChatHistory(chatId, history);

    return fullResponse;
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