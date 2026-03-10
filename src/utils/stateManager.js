/**
 * State manager to track processed forum posts persistently
 * Uses JSON file with debounced saves to prevent excessive I/O
 */

const fs = require('fs').promises;
const path = require('path');

class StateManager {
  constructor(filePath = './data/state.json') {
    this.filePath = filePath;
    this.data = {};
    this.saveTimer = null;
    this.dirPath = path.dirname(filePath);
  }

  /**
   * Load state from disk
   */
  async load() {
    try {
      const content = await fs.readFile(this.filePath, 'utf-8');
      this.data = JSON.parse(content);
    } catch (error) {
      // File doesn't exist yet or is empty - start fresh
      if (error.code !== 'ENOENT') {
        console.error('Error loading state file:', error);
      }
      this.data = { processedPosts: [] };
    }
  }

  /**
   * Add a processed post to tracking
   * @param {string} threadId - Discord thread/post ID
   */
  addProcessedPost(threadId) {
    if (!this.data.processedPosts) {
      this.data.processedPosts = [];
    }

    if (!this.data.processedPosts.includes(threadId)) {
      this.data.processedPosts.push(threadId);
    }

    this.scheduleSave();
  }

  /**
   * Check if a post has been processed
   * @param {string} threadId - Discord thread/post ID
   * @returns {boolean} True if post was already processed
   */
  isProcessed(threadId) {
    return this.data.processedPosts?.includes(threadId) ?? false;
  }

  /**
   * Get count of processed posts
   * @returns {number} Number of processed posts
   */
  getProcessedCount() {
    return this.data.processedPosts?.length ?? 0;
  }

  /**
   * Clear all processed posts (useful for testing)
   */
  async clearProcessed() {
    this.data.processedPosts = [];
    await this.save();
  }

  /**
   * General key-value storage
   */
  set(key, value) {
    this.data[key] = value;
    this.scheduleSave();
  }

  get(key, defaultValue = null) {
    return this.data[key] ?? defaultValue;
  }

  /**
   * Schedule a debounced save (prevents excessive disk writes)
   * Wait 1 second after last modification before writing
   */
  scheduleSave() {
    clearTimeout(this.saveTimer);
    this.saveTimer = setTimeout(() => this.save(), 1000);
  }

  /**
   * Save state to disk immediately
   */
  async save() {
    try {
      // Create directory if it doesn't exist
      await fs.mkdir(this.dirPath, { recursive: true });
      await fs.writeFile(this.filePath, JSON.stringify(this.data, null, 2), 'utf-8');
    } catch (error) {
      console.error('Error saving state file:', error);
    }
  }

  /**
   * Force immediate save (useful before shutdown)
   */
  async forceSave() {
    clearTimeout(this.saveTimer);
    await this.save();
  }
}

module.exports = StateManager;
