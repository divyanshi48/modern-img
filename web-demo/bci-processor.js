/**
 * BCI Image Format Processor
 * Handles real image processing for the .bci format demo
 */

class BciProcessor {
    constructor() {
        this.config = {
            tilesX: 4,
            tilesY: 4,
            mipLevels: 3,
            quality: 0.8, // JPEG-like quality factor for lossy compression
        };
        
        // Storage for processed image data
        this.originalImage = null;
        this.mipLevels = [];
        this.tiles = []; // [level][y][x]
        this.header = null;
    }
    
    /**
     * Load and process an image file
     * @param {File|Blob|String} source - Image file, blob or URL
     * @returns {Promise} - Resolves when processing is complete
     */
    async processImage(source) {
        // Load the image
        const img = await this._loadImage(source);
        this.originalImage = img;
        
        // Create canvas to work with the image
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        
        // Generate mip levels (multi-resolution pyramid)
        this.mipLevels = [];
        
        for (let level = this.config.mipLevels - 1; level >= 0; level--) {
            // Calculate dimensions for this level
            // Level 0 = smallest (lowest resolution)
            // Level max = full resolution
            const scale = Math.pow(2, level) / Math.pow(2, this.config.mipLevels - 1);
            const width = Math.max(16, Math.floor(img.width * scale));
            const height = Math.max(16, Math.floor(img.height * scale));
            
            // Resize canvas for this mip level
            canvas.width = width;
            canvas.height = height;
            
            // Draw the image at this resolution
            ctx.drawImage(img, 0, 0, width, height);
            
            // Get the image data
            const imageData = ctx.getImageData(0, 0, width, height);
            
            // Store this mip level
            this.mipLevels.push({
                width,
                height,
                imageData,
                dataUrl: canvas.toDataURL('image/jpeg', this.config.quality)
            });
        }
        
        // Reverse so level 0 is smallest, level max is largest
        this.mipLevels.reverse();
        
        // Fragment each mip level into tiles
        this._fragmentIntoTiles();
        
        // Generate header
        this._generateHeader();
        
        return {
            header: this.header,
            mipLevels: this.mipLevels.length,
            tiles: this.tiles.flat(2).length
        };
    }
    
    /**
     * Get a specific tile
     * @param {Number} level - Mip level
     * @param {Number} x - Tile X coordinate
     * @param {Number} y - Tile Y coordinate
     * @returns {Object} - Tile data
     */
    getTile(level, x, y) {
        if (!this.tiles[level] || !this.tiles[level][y] || !this.tiles[level][y][x]) {
            return null;
        }
        return this.tiles[level][y][x];
    }
    
    /**
     * Get all tiles for a specific mip level
     * @param {Number} level - Mip level
     * @returns {Array} - 2D array of tiles
     */
    getMipLevelTiles(level) {
        return this.tiles[level] || [];
    }
    
    /**
     * Get header information
     * @returns {Object} - Header data
     */
    getHeader() {
        return this.header;
    }
    
    /**
     * Fragment mip levels into tiles
     * @private
     */
    _fragmentIntoTiles() {
        this.tiles = [];
        
        // For each mip level
        for (let level = 0; level < this.mipLevels.length; level++) {
            const mip = this.mipLevels[level];
            const tileWidth = Math.ceil(mip.width / this.config.tilesX);
            const tileHeight = Math.ceil(mip.height / this.config.tilesY);
            
            // Create canvas for tile extraction
            const canvas = document.createElement('canvas');
            const ctx = canvas.getContext('2d');
            canvas.width = tileWidth;
            canvas.height = tileHeight;
            
            // Create 2D array for this level's tiles
            this.tiles[level] = [];
            
            // For each tile position
            for (let y = 0; y < this.config.tilesY; y++) {
                this.tiles[level][y] = [];
                
                for (let x = 0; x < this.config.tilesX; x++) {
                    // Calculate source rectangle
                    const srcX = x * tileWidth;
                    const srcY = y * tileHeight;
                    const srcW = Math.min(tileWidth, mip.width - srcX);
                    const srcH = Math.min(tileHeight, mip.height - srcY);
                    
                    // Clear canvas
                    ctx.clearRect(0, 0, tileWidth, tileHeight);
                    
                    // Draw this tile
                    ctx.putImageData(
                        mip.imageData, 
                        0, 0, 
                        srcX, srcY, 
                        srcW, srcH
                    );
                    
                    // Get tile data
                    const tileData = ctx.getImageData(0, 0, srcW, srcH);
                    
                    // Compress tile (in a real implementation, this would use the actual compression algorithm)
                    // For demo, we'll use JPEG at varying quality levels
                    const quality = this.config.quality * (0.7 + (level * 0.15)); // Higher quality for higher resolution levels
                    const dataUrl = canvas.toDataURL('image/jpeg', quality);
                    
                    // Calculate compressed size (approximate from base64 length)
                    const base64 = dataUrl.split(',')[1];
                    const compressedSize = Math.floor((base64.length * 3) / 4);
                    
                    // Store tile
                    this.tiles[level][y][x] = {
                        level,
                        x,
                        y,
                        width: srcW,
                        height: srcH,
                        dataUrl,
                        compressedSize,
                        originalSize: srcW * srcH * 4 // RGBA
                    };
                }
            }
        }
    }
    
    /**
     * Generate header information
     * @private
     */
    _generateHeader() {
        const originalMip = this.mipLevels[this.mipLevels.length - 1];
        
        this.header = {
            magic: 'BCI0',
            version: { major: 0, minor: 1 },
            width: originalMip.width,
            height: originalMip.height,
            tilesX: this.config.tilesX,
            tilesY: this.config.tilesY,
            mipLevels: this.config.mipLevels,
            colorSpace: 'sRGB',
            hasAlpha: false,
            
            // Calculate compression stats
            originalSize: originalMip.width * originalMip.height * 3, // RGB
            compressedSize: this.tiles.flat(2).reduce((sum, tile) => sum + tile.compressedSize, 0),
            
            // Metadata for AI features
            aiFeatures: {
                hasCaption: false,
                hasEmbedding: false,
                hasMask: false,
                hasDepth: false
            }
        };
        
        // Calculate compression ratio
        this.header.compressionRatio = (this.header.originalSize / this.header.compressedSize).toFixed(2);
    }
    
    /**
     * Load an image from various sources
     * @param {File|Blob|String} source - Image source
     * @returns {Promise<HTMLImageElement>} - Loaded image
     * @private
     */
    _loadImage(source) {
        return new Promise((resolve, reject) => {
            const img = new Image();
            
            // Set crossOrigin to anonymous to prevent tainted canvas issues
            img.crossOrigin = 'anonymous';
            
            img.onload = () => resolve(img);
            img.onerror = () => reject(new Error('Failed to load image'));
            
            if (typeof source === 'string') {
                // Source is a URL
                img.src = source;
            } else {
                // Source is a File or Blob
                img.src = URL.createObjectURL(source);
            }
        });
    }
    
    /**
     * Add AI features to the image
     * @param {Object} features - AI features to add
     * @returns {Object} - Updated header
     */
    addAiFeatures(features) {
        if (!this.header) return null;
        
        // Update header with AI features
        if (features.caption) {
            this.header.aiFeatures.hasCaption = true;
            this.header.aiFeatures.caption = features.caption;
        }
        
        if (features.embedding) {
            this.header.aiFeatures.hasEmbedding = true;
            // In a real implementation, we'd store the embedding vector
            this.header.aiFeatures.embeddingSize = features.embedding.length;
        }
        
        if (features.mask) {
            this.header.aiFeatures.hasMask = true;
            // In a real implementation, we'd store the mask data
            this.header.aiFeatures.maskType = features.maskType || 'segmentation';
        }
        
        if (features.depth) {
            this.header.aiFeatures.hasDepth = true;
            // In a real implementation, we'd store the depth map
        }
        
        return this.header;
    }
    
    /**
     * Simulate byte-range requests for progressive loading
     * @param {Function} onTileLoad - Callback when a tile is "loaded"
     * @returns {Promise} - Resolves when all tiles are loaded
     */
    simulateProgressiveLoading(onTileLoad) {
        return new Promise(resolve => {
            let tilesLoaded = 0;
            const totalTiles = this.tiles.flat(2).length;
            
            // Load tiles in progressive order (level by level)
            const loadNextTile = (level, x, y) => {
                // Get the tile
                const tile = this.getTile(level, x, y);
                
                // Simulate network delay based on tile size
                const delay = 100 + (tile.compressedSize / 1000);
                
                setTimeout(() => {
                    // Call the callback with the loaded tile
                    onTileLoad(tile);
                    
                    tilesLoaded++;
                    
                    // If all tiles are loaded, resolve
                    if (tilesLoaded === totalTiles) {
                        resolve();
                    }
                }, delay);
            };
            
            // Load tiles in level order with a visually pleasing pattern
            for (let level = 0; level < this.mipLevels.length; level++) {
                // Center tiles first, then outward
                const centerX = Math.floor(this.config.tilesX / 2);
                const centerY = Math.floor(this.config.tilesY / 2);
                
                // Calculate distance from center for each tile
                const tileOrder = [];
                
                for (let y = 0; y < this.config.tilesY; y++) {
                    for (let x = 0; x < this.config.tilesX; x++) {
                        const dx = x - centerX;
                        const dy = y - centerY;
                        const distance = Math.sqrt(dx * dx + dy * dy);
                        
                        tileOrder.push({ x, y, distance });
                    }
                }
                
                // Sort by distance from center
                tileOrder.sort((a, b) => a.distance - b.distance);
                
                // Load tiles in order
                for (const tile of tileOrder) {
                    loadNextTile(level, tile.x, tile.y);
                }
            }
        });
    }
}

// Export for use in other scripts
window.BciProcessor = BciProcessor;
