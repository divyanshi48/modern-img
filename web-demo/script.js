/**
 * BCI Image Format Demo
 * Real image processing with progressive loading
 */

document.addEventListener('DOMContentLoaded', () => {
    // DOM Elements
    const canvas = document.getElementById('imageCanvas');
    const ctx = canvas.getContext('2d');
    const tileGrid = document.getElementById('tileGrid');
    const processBtn = document.getElementById('processBtn');
    const loadBtn = document.getElementById('loadBtn');
    const resetBtn = document.getElementById('resetBtn');
    const toggleTilesBtn = document.getElementById('toggleTilesBtn');
    const progressBar = document.getElementById('progressBar');
    const loadedSizeEl = document.getElementById('loadedSize');
    const tilesLoadedEl = document.getElementById('tilesLoaded');
    const currentResEl = document.getElementById('currentRes');
    const imageInput = document.getElementById('imageInput');
    const fileName = document.getElementById('fileName');
    const compressionStats = document.getElementById('compressionStats');
    const originalSizeEl = document.getElementById('originalSize');
    const compressedSizeEl = document.getElementById('compressedSize');
    const compressionRatioEl = document.getElementById('compressionRatio');
    const aiFeatures = document.getElementById('aiFeatures');
    const imageCaption = document.getElementById('imageCaption');
    const addCaptionBtn = document.getElementById('addCaptionBtn');
    const generateEmbeddingBtn = document.getElementById('generateEmbeddingBtn');
    const generateMaskBtn = document.getElementById('generateMaskBtn');
    const generateDepthBtn = document.getElementById('generateDepthBtn');
    const embeddingStatus = document.getElementById('embeddingStatus');
    const maskStatus = document.getElementById('maskStatus');
    const depthStatus = document.getElementById('depthStatus');
    const sampleImages = document.querySelectorAll('.sample-image');
    
    // BCI Processor instance
    const bciProcessor = new BciProcessor();
    
    // Configuration
    const config = {
        tilesX: 4,
        tilesY: 4,
        mipLevels: 3,
        showTiles: true,
        totalImageSize: 0,
        loadedSize: 0,
        tilesLoaded: 0,
        totalTiles: 0,
        currentLevel: 0,
        imageSource: null,
        processedImage: null
    };
    
    // Create tile grid visualization
    function createTileGrid() {
        tileGrid.innerHTML = '';
        for (let y = 0; y < config.tilesY; y++) {
            for (let x = 0; x < config.tilesX; x++) {
                const tile = document.createElement('div');
                tile.className = 'tile';
                tile.dataset.x = x;
                tile.dataset.y = y;
                tileGrid.appendChild(tile);
            }
        }
    }
    
    // Reset the demo
    function resetDemo() {
        config.loadedSize = 0;
        config.tilesLoaded = 0;
        config.currentLevel = 0;
        config.processedImage = null;
        
        // Clear canvas
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        
        // Reset UI
        progressBar.style.width = '0%';
        loadedSizeEl.textContent = '0 KB';
        tilesLoadedEl.textContent = '0/0';
        currentResEl.textContent = '-';
        
        // Reset tiles
        document.querySelectorAll('.tile').forEach(tile => {
            tile.classList.remove('loaded');
        });
        
        // Disable buttons
        processBtn.disabled = !config.imageSource;
        loadBtn.disabled = true;
        
        // Hide stats
        compressionStats.style.display = 'none';
        aiFeatures.style.display = 'none';
    }
    
    // Format bytes to human-readable size
    function formatBytes(bytes) {
        if (bytes < 1024) return bytes + ' B';
        else if (bytes < 1048576) return (bytes / 1024).toFixed(1) + ' KB';
        else return (bytes / 1048576).toFixed(1) + ' MB';
    }
    
    // Update stats display
    function updateStats() {
        loadedSizeEl.textContent = formatBytes(config.loadedSize);
        tilesLoadedEl.textContent = `${config.tilesLoaded}/${config.totalTiles}`;
        
        // Update progress bar
        const progressPercent = config.totalTiles > 0 ? (config.tilesLoaded / config.totalTiles) * 100 : 0;
        progressBar.style.width = `${progressPercent}%`;
    }
    
    // Process an image with BCI format
    async function processImage() {
        if (!config.imageSource) return;
        
        processBtn.disabled = true;
        
        try {
            // Process the image with BCI processor
            const result = await bciProcessor.processImage(config.imageSource);
            config.processedImage = result;
            
            // Update config
            config.totalTiles = result.tiles;
            config.totalImageSize = result.header.originalSize;
            
            // Show compression stats
            originalSizeEl.textContent = formatBytes(result.header.originalSize);
            compressedSizeEl.textContent = formatBytes(result.header.compressedSize);
            compressionRatioEl.textContent = result.header.compressionRatio + 'x';
            compressionStats.style.display = 'block';
            
            // Show AI features panel
            aiFeatures.style.display = 'block';
            
            // Enable load button
            loadBtn.disabled = false;
            
            // Resize canvas to match container
            const container = canvas.parentElement;
            canvas.width = container.clientWidth;
            canvas.height = container.clientHeight;
            
            // Draw the lowest resolution version immediately
            const lowestMip = bciProcessor.getMipLevelTiles(0);
            if (lowestMip && lowestMip.length > 0) {
                for (let y = 0; y < lowestMip.length; y++) {
                    for (let x = 0; x < lowestMip[y].length; x++) {
                        const tile = lowestMip[y][x];
                        if (tile) {
                            drawTilePreview(tile);
                        }
                    }
                }
            }
            
            // Update resolution display
            const lowestMipLevel = bciProcessor.mipLevels[0];
            currentResEl.textContent = `${lowestMipLevel.width}x${lowestMipLevel.height}`;
            
        } catch (error) {
            console.error('Error processing image:', error);
            alert('Error processing image. Please try another image.');
            processBtn.disabled = false;
        }
    }
    
    // Draw a tile on the canvas
    function drawTile(tile) {
        return new Promise(resolve => {
            // Create an image element
            const img = new Image();
            img.onload = () => {
                // Calculate position on canvas
                const canvasWidth = canvas.width;
                const canvasHeight = canvas.height;
                const tileWidth = canvasWidth / config.tilesX;
                const tileHeight = canvasHeight / config.tilesY;
                const x = tile.x * tileWidth;
                const y = tile.y * tileHeight;
                
                // Draw the tile
                ctx.drawImage(img, x, y, tileWidth, tileHeight);
                
                // Mark tile as loaded in the visualization
                const tileElements = document.querySelectorAll('.tile');
                const index = tile.y * config.tilesX + tile.x;
                if (tileElements[index]) {
                    tileElements[index].classList.add('loaded');
                }
                
                // Update stats
                config.loadedSize += tile.compressedSize;
                config.tilesLoaded++;
                updateStats();
                
                resolve();
            };
            img.onerror = () => {
                console.error('Error loading tile image');
                resolve();
            };
            img.src = tile.dataUrl;
        });
    }
    
    // Draw a preview of a tile (without animation or stats update)
    function drawTilePreview(tile) {
        const img = new Image();
        img.onload = () => {
            const canvasWidth = canvas.width;
            const canvasHeight = canvas.height;
            const tileWidth = canvasWidth / config.tilesX;
            const tileHeight = canvasHeight / config.tilesY;
            const x = tile.x * tileWidth;
            const y = tile.y * tileHeight;
            ctx.drawImage(img, x, y, tileWidth, tileHeight);
        };
        img.src = tile.dataUrl;
    }
    
    // Start the progressive loading demo
    async function startProgressiveLoading() {
        if (!config.processedImage) return;
        
        // Reset stats
        config.loadedSize = 0;
        config.tilesLoaded = 0;
        config.currentLevel = 0;
        
        // Reset UI
        progressBar.style.width = '0%';
        loadedSizeEl.textContent = '0 KB';
        tilesLoadedEl.textContent = `0/${config.totalTiles}`;
        
        // Reset tiles
        document.querySelectorAll('.tile').forEach(tile => {
            tile.classList.remove('loaded');
        });
        
        // Clear canvas
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        
        // Disable buttons during loading
        loadBtn.disabled = true;
        processBtn.disabled = true;
        
        // Load each mip level in sequence
        for (let level = 0; level < bciProcessor.config.mipLevels; level++) {
            config.currentLevel = level;
            
            // Update resolution display
            const mipLevel = bciProcessor.mipLevels[level];
            currentResEl.textContent = `${mipLevel.width}x${mipLevel.height}`;
            
            // Get tiles for this level
            const tiles = bciProcessor.getMipLevelTiles(level);
            
            // Load tiles in a visually interesting pattern - center out
            const loadOrder = [];
            
            // Calculate center
            const centerY = Math.floor(tiles.length / 2);
            const centerX = tiles[centerY] ? Math.floor(tiles[centerY].length / 2) : 0;
            
            // Calculate distance from center for each tile
            for (let y = 0; y < tiles.length; y++) {
                for (let x = 0; x < tiles[y].length; x++) {
                    const dx = x - centerX;
                    const dy = y - centerY;
                    const distance = Math.sqrt(dx * dx + dy * dy);
                    loadOrder.push({ tile: tiles[y][x], distance });
                }
            }
            
            // Sort by distance from center
            loadOrder.sort((a, b) => a.distance - b.distance);
            
            // Load tiles in order
            for (const item of loadOrder) {
                await drawTile(item.tile);
                // Add a small delay between tiles for visual effect
                await new Promise(resolve => setTimeout(resolve, 50));
            }
        }
        
        // Re-enable buttons
        loadBtn.disabled = false;
        processBtn.disabled = false;
        
        console.log('Progressive loading complete!');
    }
    
    // Toggle tile grid visibility
    function toggleTiles() {
        config.showTiles = !config.showTiles;
        tileGrid.style.display = config.showTiles ? 'grid' : 'none';
    }
    
    // Handle file input change
    function handleFileInputChange(e) {
        const file = e.target.files[0];
        if (file) {
            fileName.textContent = file.name;
            config.imageSource = file;
            processBtn.disabled = false;
            resetDemo();
        }
    }
    
    // Handle sample image click
    function handleSampleImageClick(e) {
        const src = e.currentTarget.dataset.src;
        if (src) {
            fileName.textContent = 'Sample image';
            config.imageSource = src;
            processBtn.disabled = false;
            resetDemo();
        }
    }
    
    // Add AI features
    function addAiFeatures() {
        if (!config.processedImage) return;
        
        // Add caption if provided
        if (imageCaption.value) {
            const features = {
                caption: imageCaption.value
            };
            bciProcessor.addAiFeatures(features);
            alert('Caption added to BCI image!');
        }
    }
    
    // Generate AI embedding
    function generateEmbedding() {
        if (!config.processedImage) return;
        
        embeddingStatus.textContent = 'Generating...';
        
        // Simulate embedding generation
        setTimeout(() => {
            // Create a random 512-dimension embedding vector (simplified)
            const embedding = Array.from({ length: 512 }, () => Math.random() - 0.5);
            
            bciProcessor.addAiFeatures({ embedding });
            embeddingStatus.textContent = '✓ 512-dim vector';
        }, 1500);
    }
    
    // Generate segmentation mask
    function generateMask() {
        if (!config.processedImage) return;
        
        maskStatus.textContent = 'Generating...';
        
        // Simulate mask generation
        setTimeout(() => {
            bciProcessor.addAiFeatures({ mask: true, maskType: 'segmentation' });
            maskStatus.textContent = '✓ Generated';
        }, 2000);
    }
    
    // Generate depth map
    function generateDepth() {
        if (!config.processedImage) return;
        
        depthStatus.textContent = 'Generating...';
        
        // Simulate depth map generation
        setTimeout(() => {
            bciProcessor.addAiFeatures({ depth: true });
            depthStatus.textContent = '✓ Generated';
        }, 2500);
    }
    
    // Initialize
    function init() {
        createTileGrid();
        resetDemo();
        
        // Event listeners
        imageInput.addEventListener('change', handleFileInputChange);
        processBtn.addEventListener('click', processImage);
        loadBtn.addEventListener('click', startProgressiveLoading);
        resetBtn.addEventListener('click', resetDemo);
        toggleTilesBtn.addEventListener('click', toggleTiles);
        addCaptionBtn.addEventListener('click', addAiFeatures);
        generateEmbeddingBtn.addEventListener('click', generateEmbedding);
        generateMaskBtn.addEventListener('click', generateMask);
        generateDepthBtn.addEventListener('click', generateDepth);
        
        // Sample images
        sampleImages.forEach(img => {
            img.addEventListener('click', handleSampleImageClick);
        });
        
        // Handle window resize
        window.addEventListener('resize', () => {
            if (canvas.width > 0 && config.processedImage) {
                const container = canvas.parentElement;
                canvas.width = container.clientWidth;
                canvas.height = container.clientHeight;
                
                // Redraw the current state
                if (config.currentLevel >= 0) {
                    for (let level = 0; level <= config.currentLevel; level++) {
                        const tiles = bciProcessor.getMipLevelTiles(level);
                        for (let y = 0; y < tiles.length; y++) {
                            for (let x = 0; x < tiles[y].length; x++) {
                                drawTilePreview(tiles[y][x]);
                            }
                        }
                    }
                }
            }
        });
    }
    
    // Start the demo
    init();
});
