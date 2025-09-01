import { MindARThree } from "https://cdn.jsdelivr.net/npm/mind-ar@1.2.5/dist/mindar-image-three.prod.js";
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.157.0/build/three.module.js";
import { GLTFLoader } from "https://cdn.jsdelivr.net/npm/three@0.157.0/examples/jsm/loaders/GLTFLoader.js";

document.addEventListener("DOMContentLoaded", async () => {
  // Create a scanning UI that appears before AR starts
  createScanningUI();
  
  // Initialize MindAR with better camera settings
  const mindarThree = new MindARThree({
    container: document.querySelector("#ar-container"),
    imageTargetSrc: "./assets/targets/postcard.mind",
    uiScanning: false, // We'll handle our own scanning UI
    uiLoading: true,   // Show loading indicator
    maxTrack: 1        // Only track one image for better stability
  });
  
  const { renderer, scene, camera } = mindarThree;
  
  // FIXED: Set proper camera perspective settings for better AR experience
  camera.fov = 60; // Standard field of view for AR
  camera.near = 0.01; // Very close near plane for AR
  camera.far = 1000; // Far plane for distant objects
  camera.updateProjectionMatrix();
  
  // FIXED: Set proper renderer settings for better AR performance
  renderer.setPixelRatio(window.devicePixelRatio);
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  
  // SOFT LIGHTING: Add gentle global scene lighting for better perspective and visibility
  const globalAmbientLight = new THREE.AmbientLight(0xffffff, 0.3);
  scene.add(globalAmbientLight);
  
  const globalDirectionalLight = new THREE.DirectionalLight(0xffffff, 0.4);
  globalDirectionalLight.position.set(0, 1, 0);
  scene.add(globalDirectionalLight);
  
  // Main anchor for the target image
  const anchor = mindarThree.addAnchor(0);
  
  // Store clickable meshes
  const clickableMeshes = [];
  
  // Debug mode disabled - no visual helpers
  const DEBUG_MODE = false; // Set to false for clean appearance
  if (DEBUG_MODE) {
    const gridHelper = new THREE.GridHelper(2, 20);
    anchor.group.add(gridHelper);
  }
  
  // IMPROVED: Anchor points moved further from center to avoid overlapping with 3D model
  // Values from -0.5 to 0.5 on both axes, with (0,0) at center
  const anchorPoints = [
    new THREE.Vector3(0.35, 0.25, 0),   // Further right in the 'U' of DUBAI
    new THREE.Vector3(0.15, -0.35, 0),  // Further right and down from center
    new THREE.Vector3(-0.4, 0.2, 0)     // Further left in the 'D' of DUBAI
  ];
  
  // Label positions moved further away from center to prevent overlapping
  const labelPositions = [
    new THREE.Vector3(0.35, 0.5, 0),    // Further top-right, away from model
    new THREE.Vector3(0.15, -0.55, 0),  // Further down and right, away from model
    new THREE.Vector3(-0.4, 0.45, 0)    // Further top-left, away from model
  ];
  
  // Set text for labels
  const labelTexts = [
    "Visit Our Website",
    "Explore Dubai",
    "Explore Maps byDisrupt"
  ];
  
  // Set URLs for labels
  const labelUrls = [
    "https://www.bydisrupt.com/",
    "https://en.wikipedia.org/wiki/Dubai",
    "https://www.bydisrupt.com/map-bydisrupt"
  ];
  
  // FIXED: Load the Burj Khalifa 3D model with better perspective handling
  const loadBurjKhalifaModel = async () => {
    const loader = new GLTFLoader();
    
    try {
      console.log('Loading Burj Khalifa model...');
      
      // Load the actual model from the targets folder
      const gltf = await loader.loadAsync('./assets/targets/burj_khalifa.glb');
      const model = gltf.scene;
      
      // Create a group to hold the model
      const burjGroup = new THREE.Group();
      
      // FIXED: Larger scaling for more impressive AR experience
      const postcardSize = 1.0; // Assuming postcard is 1 unit in AR space
      const modelHeight = 0.6; // Increased height for more impressive presence
      
      // Calculate scale to achieve desired height
      const boundingBox = new THREE.Box3().setFromObject(model);
      const modelActualHeight = boundingBox.max.y - boundingBox.min.y;
      const scale = modelHeight / modelActualHeight;
      
      model.scale.set(scale, scale, scale);
      
      // FIXED: Center the model properly
      boundingBox.setFromObject(model);
      const center = boundingBox.getCenter(new THREE.Vector3());
      model.position.sub(center);
      
      // FIXED: Position model to stand upright on postcard surface
      model.position.y = 0; // Bottom of model touches postcard
      
      // FIXED: Ensure model faces camera properly
      model.rotation.x = 0;
      model.rotation.y = 0;
      model.rotation.z = 0;
      
      // TEXTURE FIX: Ensure materials render properly without modifying properties
      model.traverse((child) => {
        if (child.isMesh) {
          // Make sure materials are visible
          if (child.material) {
            // Only update the material, don't change any properties
            child.material.needsUpdate = true;
            
            console.log(`Burj mesh: ${child.name}, Material: ${child.material.type}, Has texture: ${!!child.material.map}`);
          }
        }
      });
      
      // SOFT LIGHTING: Gentle lighting setup for AR perspective
      const ambientLight = new THREE.AmbientLight(0xffffff, 0.4); // Softer ambient light
      burjGroup.add(ambientLight);
      
      const directionalLight = new THREE.DirectionalLight(0xffffff, 0.5);
      directionalLight.position.set(0, 1, 1); // Light from above and front
      directionalLight.castShadow = false; // Disable shadows for better AR performance
      burjGroup.add(directionalLight);
      
      // Add gentle fill light from opposite side
      const fillLight = new THREE.DirectionalLight(0xffffff, 0.3);
      fillLight.position.set(0, 0.5, -1);
      burjGroup.add(fillLight);
      
      burjGroup.add(model);
      console.log('Burj Khalifa model loaded successfully');
      return burjGroup;
      
    } catch (error) {
      console.error('Error loading Burj Khalifa model:', error);
      
      // FIXED: Better fallback model with proper AR perspective
      const fallbackGroup = new THREE.Group();
      
      // Create a more realistic building shape
      const baseGeometry = new THREE.BoxGeometry(0.2, 0.1, 0.2);
      const baseMaterial = new THREE.MeshBasicMaterial({ color: 0x666666 });
      const base = new THREE.Mesh(baseGeometry, baseMaterial);
      base.position.y = 0.05; // Half height to put bottom at Y=0
      fallbackGroup.add(base);
      
      // Main building structure
      const buildingGeometry = new THREE.BoxGeometry(0.15, 0.4, 0.15);
      const buildingMaterial = new THREE.MeshBasicMaterial({ color: 0x888888 });
      const building = new THREE.Mesh(buildingGeometry, buildingMaterial);
      building.position.y = 0.3; // Above base
      fallbackGroup.add(building);
      
      // Spire on top
      const spireGeometry = new THREE.ConeGeometry(0.02, 0.1, 8);
      const spireMaterial = new THREE.MeshBasicMaterial({ color: 0xffffff });
      const spire = new THREE.Mesh(spireGeometry, spireMaterial);
      spire.position.y = 0.65; // At the top
      fallbackGroup.add(spire);
      
      console.log('Using fallback Burj Khalifa model - check if burj_khalifa.glb exists in assets/targets/');
      return fallbackGroup;
    }
  };


  
  // Function to test all animations
  const testAllAnimations = (human) => {
    console.log('🧪 Testing all animations...');
    const animations = human.userData.animations;
    const animNames = Object.keys(animations);
    
    animNames.forEach((animName, index) => {
      setTimeout(() => {
        console.log(`🧪 Testing animation: ${animName}`);
        
        // Stop ALL animations first
        Object.keys(animations).forEach(animKey => {
          const action = animations[animKey];
          if (action.isRunning()) {
            console.log(`  - Stopping ${animKey}`);
            action.stop();
            action.reset();
          }
        });
        
        // Wait a frame to ensure all animations are stopped
        requestAnimationFrame(() => {
          // Play test animation
          console.log(`  - Starting ${animName}`);
          animations[animName].setLoop(THREE.LoopRepeat, Infinity);
          animations[animName].play();
          human.userData.currentAnimation = animName;
          
          // Update UI if it exists
          const currentAnimSpan = document.getElementById('current-anim');
          if (currentAnimSpan) {
            currentAnimSpan.textContent = animName;
          }
          
          console.log(`✅ Test animation ${animName} is now playing`);
          
          // Check if it's actually running
          setTimeout(() => {
            const action = animations[animName];
            console.log(`🔍 ${animName} status:`, {
              isRunning: action.isRunning(),
              time: action.time,
              weight: action.weight
            });
          }, 200);
        });
        
      }, index * 2000); // Test each animation for 2 seconds
    });
    
    // Return to the original animation after testing
    setTimeout(() => {
      const originalAnim = Object.keys(animations)[0];
      if (animations[originalAnim]) {
        console.log(`🔄 Returning to original animation: ${originalAnim}`);
        
        // Stop all animations first
        Object.keys(animations).forEach(animKey => {
          const action = animations[animKey];
          if (action.isRunning()) {
            action.stop();
            action.reset();
          }
        });
        
        // Wait a frame then start original
        requestAnimationFrame(() => {
          animations[originalAnim].setLoop(THREE.LoopRepeat, Infinity);
          animations[originalAnim].play();
          human.userData.currentAnimation = originalAnim;
          
          const currentAnimSpan = document.getElementById('current-anim');
          if (currentAnimSpan) {
            currentAnimSpan.textContent = originalAnim;
          }
        });
      }
    }, (animNames.length + 1) * 2000);
  };

  // Function to create animation controls UI
  const createAnimationControls = (human) => {
    const controlsDiv = document.createElement('div');
    controlsDiv.id = 'animation-controls';
    controlsDiv.style.cssText = `
      position: fixed;
      top: 20px;
      right: 20px;
      background: rgba(0, 0, 0, 0.8);
      color: white;
      padding: 15px;
      border-radius: 10px;
      font-family: Arial, sans-serif;
      z-index: 1000;
      min-width: 200px;
    `;
    
    controlsDiv.innerHTML = `
      <h3 style="margin: 0 0 10px 0; font-size: 16px;">🎬 Character Animation</h3>
      <div style="margin-bottom: 10px;">
        <label style="display: block; margin-bottom: 5px;">Current: <span id="current-anim">${human.userData.currentAnimation || 'None'}</span></label>
      </div>
      <div style="display: flex; flex-direction: column; gap: 8px;">
        ${Object.keys(human.userData.animations).map(animName => 
          `<button onclick="switchAnimation('${animName}')" style="
            padding: 8px 12px; 
            background: #4CAF50; 
            border: none; 
            color: white; 
            border-radius: 5px; 
            cursor: pointer;
            font-size: 12px;
          ">${animName}</button>`
        ).join('')}
        <button onclick="testAllAnimations()" style="
          padding: 8px 12px; 
          background: #FF9800; 
          border: none; 
          color: white; 
          border-radius: 5px; 
          cursor: pointer;
          font-size: 12px;
          margin-top: 5px;
        ">🧪 Test All Animations</button>
        <button onclick="stopAllAnimations()" style="
          padding: 8px 12px; 
          background: #f44336; 
          border: none; 
          color: white; 
          border-radius: 5px; 
          cursor: pointer;
          font-size: 12px;
          margin-top: 5px;
        ">⏹️ Stop All Animations</button>
      </div>
    `;
    
    document.body.appendChild(controlsDiv);
    
    // Add global functions
    window.switchAnimation = (animationName) => {
      anchor.group.traverse(child => {
        if (child.userData.animations && child.userData.animations[animationName]) {
          // Stop all animations on this object
          Object.values(child.userData.animations).forEach(action => {
            action.stop();
            action.reset();
          });
          
          // Start selected animation
          child.userData.animations[animationName].play();
          child.userData.currentAnimation = animationName;
        }
      });
      
      // Update UI
      const currentAnimSpan = document.getElementById('current-anim');
      if (currentAnimSpan) {
        currentAnimSpan.textContent = animationName;
      }
    };
    
    // Add global functions
    window.testAllAnimations = () => {
      console.log('🧪 Manual test of all animations triggered');
      if (human.userData.animations) {
        testAllAnimations(human);
      } else {
        console.error('❌ No animations available for testing');
      }
    };
    
    window.stopAllAnimations = () => {
      console.log('⏹️ Stopping all animations manually');
      if (human.userData.animations) {
        Object.keys(human.userData.animations).forEach(animKey => {
          const action = human.userData.animations[animKey];
          if (action.isRunning()) {
            console.log(`  - Stopping ${animKey}`);
            action.stop();
            action.reset();
          }
        });
        
        // Update UI
        const currentAnimSpan = document.getElementById('current-anim');
        if (currentAnimSpan) {
          currentAnimSpan.textContent = 'Stopped';
        }
        
        console.log('✅ All animations stopped');
      } else {
        console.error('❌ No animations available');
      }
    };
  };

  // NEW: Load animated horse character with GLB animation mixer
  const loadAnimatedHorse = async () => {
    const loader = new GLTFLoader();
    
    try {
      console.log('🐎 Loading animated horse character...');
      
      // Load the horse GLB file
      const gltf = await loader.loadAsync('./assets/targets/horse.glb');
      const horse = gltf.scene;
      
      // Validate the loaded model
      if (!horse) {
        throw new Error('Failed to load horse model - scene is null');
      }
      
      // Check if the model has any meshes
      let meshCount = 0;
      let hasSkeleton = false;
      horse.traverse((child) => {
        if (child.isMesh) {
          meshCount++;
          console.log('🐎 Found horse mesh:', child.name, 'with', child.geometry.attributes.position.count, 'vertices');
          
          // Check if mesh has skeleton/bones
          if (child.skeleton) {
            hasSkeleton = true;
            console.log('  - Horse has skeleton with', child.skeleton.bones.length, 'bones');
          }
        }
      });
      
      console.log(`✅ Horse model loaded with ${meshCount} meshes, has skeleton: ${hasSkeleton}`);
      
      if (meshCount === 0) {
        throw new Error('Horse model has no meshes');
      }
      
      // Create a group to hold the horse
      const horseGroup = new THREE.Group();
      horseGroup.name = 'horseGroup';
      
      // Scale and position the horse - make it bigger and more visible
      horse.scale.set(0.035, 0.035, 0.035);
      horse.position.set(0, 0, 0);
      
      // Rotate the horse 180 degrees to face the opposite direction
      horse.rotation.y = Math.PI; // Face backward (180 degrees)
      
      horseGroup.add(horse);
      
      // Position the horse group behind the building for depth
      horseGroup.position.set(-0.1, 0, 0);
      
      // Add circular walking animation data to the horse group
      horseGroup.userData.walkingAnimation = {
        time: 0,
        radius: 0.25,        // Walking circle radius around the building (smaller for realistic walking)
        speed: 0.01,         // Walking speed (extremely slow - snail pace)
        baseY: 0,            // Base Y position (ground level)
        stepHeight: 0.02,    // How much the horse goes up and down while walking
        centerOffset: new THREE.Vector3(0, 0, 0), // Center of the walking circle (building center)
        walkCycleDuration: 2.0 // Duration of one complete walk cycle in seconds
      };
      
      // Set up GLB animation mixer for the horse
      if (gltf.animations.length > 0) {
        console.log('🐎 Setting up horse animation mixer...');
        
        // Create animation mixer for the horse
        const mixer = new THREE.AnimationMixer(horse);
        
        // Store all available animations
        const animations = {};
        gltf.animations.forEach((clip, index) => {
          const action = mixer.clipAction(clip);
          animations[clip.name] = action;
          console.log(`🐎 Horse animation ${index}: ${clip.name} (${clip.duration}s) - Action created`);
        });
        
        // Store animations in userData for easy access
        horse.userData.animations = animations;
        horse.userData.mixer = mixer;
        horseGroup.userData.mixer = mixer;
        horseGroup.userData.animations = animations;
        
        // Store mixer in the horse's children as well for better accessibility
        horse.traverse((child) => {
          if (child.isMesh || child.isGroup) {
            child.userData.mixer = mixer;
            child.userData.animations = animations;
          }
        });
        
        // Start with Walk animation if available, otherwise use the first one
        let currentAnimation = 'Walk';
        if (!animations['Walk'] && !animations['walk']) {
          // Try to find any animation that might be the main one
          const possibleNames = ['Idle', 'idle', 'Run', 'run', 'Walk', 'walk', 'Trot', 'trot'];
          for (const name of possibleNames) {
            if (animations[name]) {
              currentAnimation = name;
              break;
            }
          }
          // If still no match, use the first available animation
          if (!animations[currentAnimation]) {
            currentAnimation = Object.keys(animations)[0];
          }
        }
        
        // Play the current animation
        if (animations[currentAnimation]) {
          animations[currentAnimation].setLoop(THREE.LoopRepeat, Infinity);
          animations[currentAnimation].play();
          horse.userData.currentAnimation = currentAnimation;
          
          console.log(`🐎 Playing horse animation: ${currentAnimation}`);
          console.log(`✅ Horse GLB animations set up successfully!`);
          console.log(`Available horse animations: ${Object.keys(animations).join(', ')}`);
        }
        
        // Test the mixer immediately
        mixer.update(0.016);
        console.log('✅ Horse mixer updated successfully, time:', mixer.time);
        
      } else {
        console.log('⚠️ No animations found in horse GLB file - horse will be static');
        

      }
      
      // Ensure all meshes are visible and properly set up
      horse.traverse((child) => {
        if (child.isMesh) {
          child.visible = true;
          child.frustumCulled = false;
          
          // TEXTURE FIX: DON'T modify ANY material properties
          if (child.material) {
            // Only update the material, don't change any properties
            child.material.needsUpdate = true;
            
            console.log(`Horse mesh: ${child.name}, Material: ${child.material.type}, Has texture: ${!!child.material.map}`);
          }
        }
      });
      
      // Add soft lighting for the horse
      const horseLight = new THREE.AmbientLight(0xffffff, 0.3);
      horseGroup.add(horseLight);
      
      console.log('✅ Animated horse character loaded successfully!');
      console.log('🐎 Circular walking animation configured:');
      console.log('  - Walking in a circle around the building (radius: 0.25 units - smaller for realistic walking)');
      console.log('  - Walking speed:', 0.01, 'units per second (extremely slow - snail pace)');
      console.log('  - Horse size increased to 0.035 for better visibility');
      console.log('  - No more gliding - extremely slow, natural movement');
      console.log('  - Creates beautiful depth effect around the Burj Khalifa');
      console.log('  - Will take a very long time to complete one circle!');
      return horseGroup;
      
    } catch (error) {
      console.error('❌ Failed to load animated horse character:', error);
      throw error;
    }
  };

  // NEW: Load your animated human character with GLB animation mixer
  const loadAnimatedHuman = async () => {
    const loader = new GLTFLoader();
    
    try {
      console.log('Loading your animated human character...');
      
      // Load your animated human GLB file
      const gltf = await loader.loadAsync('./assets/targets/human.glb');
      const human = gltf.scene;
      
      // Validate the loaded model
      if (!human) {
        throw new Error('Failed to load human model - scene is null');
      }
      
      // Check if the model has any meshes
      let meshCount = 0;
      let hasSkeleton = false;
      human.traverse((child) => {
        if (child.isMesh) {
          meshCount++;
          console.log('Found mesh:', child.name, 'with', child.geometry.attributes.position.count, 'vertices');
          
          // Check geometry attributes
          const attrs = child.geometry.attributes;
          console.log('  - Geometry attributes:', Object.keys(attrs));
          if (attrs.position) {
            console.log('    - Position vertices:', attrs.position.count);
          }
          if (attrs.normal) {
            console.log('    - Normal vertices:', attrs.normal.count);
          }
          if (attrs.uv) {
            console.log('    - UV vertices:', attrs.uv.count);
          }
          
          // Check if mesh has skeleton/bones
          if (child.skeleton) {
            hasSkeleton = true;
            console.log('  - Has skeleton with', child.skeleton.bones.length, 'bones');
          }
          
          // Check if mesh has morph targets
          if (child.morphTargetDictionary) {
            console.log('  - Has morph targets:', Object.keys(child.morphTargetDictionary));
          }
        }
      });
      
      console.log(`✅ Human model loaded with ${meshCount} meshes, has skeleton: ${hasSkeleton}`);
      
      if (meshCount === 0) {
        throw new Error('Human model has no meshes');
      }
      
      // DEBUG: Check what animations are in the GLB file
      console.log('GLB animations found:', gltf.animations.length);
      gltf.animations.forEach((clip, index) => {
        console.log(`Animation ${index}: ${clip.name} (${clip.duration}s)`);
          console.log(`  - Tracks:`, clip.tracks.length);
          console.log(`  - Duration:`, clip.duration, 'seconds');
          console.log(`  - Loop:`, clip.loop);
          
          // Check animation tracks in detail
          clip.tracks.forEach((track, trackIndex) => {
            if (trackIndex < 3) { // Only show first 3 tracks to avoid spam
              console.log(`    Track ${trackIndex}:`, {
                name: track.name,
                type: track.constructor.name,
                times: track.times.length,
                values: track.values.length
              });
            }
          });
          
          // Check if this is one of the expected animations
          if (clip.name.toLowerCase().includes('idle') || clip.name.toLowerCase().includes('run') || clip.name.toLowerCase().includes('walk')) {
            console.log(`🎯 Found expected animation: ${clip.name}`);
          }
          
          // Log the exact name for debugging
          console.log(`📝 Animation name: "${clip.name}" (length: ${clip.name.length})`);
        });
      
      // Create a group to hold the human
      const humanGroup = new THREE.Group();
      
      // Scale the human appropriately for AR
      const humanHeight = 0.4; // Adjust this size as needed
      const boundingBox = new THREE.Box3().setFromObject(human);
      const humanActualHeight = boundingBox.max.y - boundingBox.min.y;
      const scale = humanHeight / humanActualHeight;
      
      human.scale.set(scale, scale, scale);
      
      // Position human so feet touch the postcard surface
      boundingBox.setFromObject(human);
      const bottomY = boundingBox.min.y;
      human.position.y = -bottomY;
      
      // Store the base Y position for animation
      human.userData.baseY = -bottomY;
      
      // Position to the right of the building
      human.position.x = 0.4;
      human.position.z = 0;
      
      // Add walking animation data to the human group
      humanGroup.userData.walkingAnimation = {
        time: 0,
        startX: 0.2,         // Start position (closer to building)
        endX: 0.6,           // End position (further right)
        speed: 0.15,         // Walking speed (moderate pace)
        walking: true,        // Whether human is currently walking
        baseY: 0,            // Base Y position (ground level)
        stepHeight: 0.01     // How much the human goes up and down while walking
      };
      
      // Add bounding box visualization in debug mode
      if (DEBUG_MODE) {
        const boxHelper = new THREE.Box3Helper(boundingBox, 0x00ff00);
        humanGroup.add(boxHelper);
        console.log('🟢 Added bounding box helper for human');
      }
      
      // Test if the human responds to position changes
      console.log('🧪 Testing human position responsiveness...');
      console.log('Initial position:', human.position);
      
      // Try a small position change to see if it's visible
      setTimeout(() => {
        human.position.x += 0.01;
        console.log('Position after small change:', human.position);
      }, 1000);
      
      // Test rotation responsiveness
      setTimeout(() => {
        human.rotation.y += 0.1;
        console.log('Rotation after change:', human.rotation);
      }, 2000);
      
      // Test if human is actually in the scene
      setTimeout(() => {
        console.log('🔍 Human scene presence check:');
        console.log('- Human in anchor group:', anchor.group.children.includes(human));
        console.log('- Human in scene:', scene.children.includes(anchor.group));
        console.log('- Human world position:', human.getWorldPosition(new THREE.Vector3()));
        console.log('- Human visible:', human.visible);
        console.log('- Human children count:', human.children.length);
        
        // Test if human is actually being rendered
        console.log('🎨 Human rendering check:');
        console.log('- Human frustum culled:', human.frustumCulled);
        console.log('- Human render order:', human.renderOrder);
        console.log('- Human matrix world:', human.matrixWorld);
        
        // Check if any children are visible
        let visibleChildren = 0;
        human.traverse((child) => {
          if (child.visible) visibleChildren++;
        });
        console.log('- Visible children:', visibleChildren);
        
        // Test if human responds to manual animation
        console.log('🎬 Testing manual animation...');
        if (human.userData.mixer) {
          console.log('- Mixer found, testing update...');
          const beforeTime = human.userData.mixer.time;
          human.userData.mixer.update(0.1);
          const afterTime = human.userData.mixer.time;
          console.log(`  - Mixer time: ${beforeTime.toFixed(4)} -> ${afterTime.toFixed(4)}`);
        } else {
          console.log('- No mixer found, testing fallback animation...');
          if (human.userData.fallbackAnimation) {
            console.log('- Fallback animation found, testing...');
            human.userData.fallbackAnimation.time += 0.1;
            console.log(`  - Fallback time: ${human.userData.fallbackAnimation.time.toFixed(4)}`);
          }
        }
        
        // Create animation controls UI
        // Animation controls UI removed - just continuous walk animation
      }, 3000);
      
      // CRITICAL: Set up GLB animation mixer
      if (gltf.animations.length > 0) {
        console.log('🔍 Setting up animation mixer...');
        console.log('Human object structure:', human);
        console.log('Human children:', human.children);
        
        // Create animation mixer for the human
        const mixer = new THREE.AnimationMixer(human);
        
        // Store all available animations
        const animations = {};
        gltf.animations.forEach((clip, index) => {
          const action = mixer.clipAction(clip);
          animations[clip.name] = action;
          console.log(`📹 Animation ${index}: ${clip.name} (${clip.duration}s) - Action created`);
        });
        
        // Store animations in userData for easy access
        human.userData.animations = animations;
        human.userData.mixer = mixer;
        humanGroup.userData.mixer = mixer;
        humanGroup.userData.animations = animations;
        
        // Store mixer in the human's children as well for better accessibility
        human.traverse((child) => {
          if (child.isMesh || child.isGroup) {
            child.userData.mixer = mixer;
            child.userData.animations = animations;
          }
        });
        
        // Start with Walk animation if available, otherwise use the first one
        let currentAnimation = 'Walk';
        if (!animations['Walk'] && !animations['walk']) {
          // Try to find any animation that might be the main one
          const possibleNames = ['Idle', 'idle', 'Run', 'run', 'Walk', 'walk'];
          for (const name of possibleNames) {
            if (animations[name]) {
              currentAnimation = name;
              break;
            }
          }
          // If still no match, use the first available animation
          if (!animations[currentAnimation]) {
            currentAnimation = Object.keys(animations)[0];
          }
        }
        
        // Play the current animation
        if (animations[currentAnimation]) {
          animations[currentAnimation].setLoop(THREE.LoopRepeat, Infinity);
          animations[currentAnimation].play();
          human.userData.currentAnimation = currentAnimation;
          
          console.log(`🎬 Playing animation: ${currentAnimation}`);
          console.log(`✅ GLB animations set up successfully!`);
          console.log(`Available animations: ${Object.keys(animations).join(', ')}`);
          
          // Log all available animations for debugging
          Object.keys(animations).forEach(animName => {
            console.log(`  📹 ${animName}: ${animations[animName].getClip().duration}s`);
          });
        }
        
        // Test the mixer immediately
        mixer.update(0.016); // Update with 16ms delta time
        console.log('✅ Mixer updated successfully, time:', mixer.time);
        
        // Check if bones are actually being animated
        if (hasSkeleton) {
          console.log('🔍 Checking bone animation...');
          human.traverse((child) => {
            if (child.isMesh && child.skeleton) {
              const bones = child.skeleton.bones;
              console.log(`Mesh ${child.name} has ${bones.length} bones`);
              bones.forEach((bone, index) => {
                if (index < 3) { // Only log first 3 bones to avoid spam
                  console.log(`  Bone ${index}: ${bone.name}, position:`, bone.position);
                }
              });
            }
          });
        }
        
        // Test animation state after update
        console.log('🎬 Animation state after mixer update:');
        console.log('- Mixer time:', mixer.time);
        console.log('- Active actions:', mixer._actions.length);
        mixer._actions.forEach((action, index) => {
          console.log(`  Action ${index}:`, {
            name: action.getClip().name,
            isRunning: action.isRunning(),
            time: action.time,
            weight: action.weight
          });
        });
        
      } else {
        console.log('⚠️ No animations found in GLB file - human will be static');
        

        

      }
      
      // Add soft lighting for the human
      const humanLight = new THREE.AmbientLight(0xffffff, 0.3);
      humanGroup.add(humanLight);
      
      // Ensure human is visible and handle materials
      human.traverse((child) => {
        if (child.isMesh) {
          child.visible = true;
          child.frustumCulled = false;
          
          // TEXTURE FIX: DON'T modify ANY material properties
          if (child.material) {
            // Only update the material, don't change any properties
            child.material.needsUpdate = true;
            
            console.log(`Human mesh: ${child.name}, Material: ${child.material.type}, Has texture: ${!!child.material.map}`);
          }
        }
      });
      
      humanGroup.add(human);
      console.log('Your animated human character loaded successfully!');
      console.log('🚶 Human walking animation configured:');
      console.log('  - Walking back and forth from X:', 0.2, 'to', 0.6);
      console.log('  - Walking speed:', 0.15, 'units per second (moderate pace)');
      console.log('  - Will turn around at each end and walk back');
      
      return humanGroup;
      
    } catch (error) {
      console.error('Error loading your human character:', error);
      console.log('Please place your human.glb file in ./assets/targets/ folder');
      
      // Return empty group if no human found
      return new THREE.Group();
    }
  };

  // NEW: Load animated griffin_fly character with GLB animation mixer
  const loadAnimatedGriffin = async () => {
    const loader = new GLTFLoader();
    
    try {
      console.log('🦅 Loading animated griffin_fly character...');
      
      // Load the griffin_fly GLB file
      const gltf = await loader.loadAsync('./assets/targets/griffin_fly.glb');
      const griffin = gltf.scene;
      
      // Validate the loaded model
      if (!griffin) {
        throw new Error('Failed to load griffin_fly model - scene is null');
      }
      
      // Check if the model has any meshes
      let meshCount = 0;
      let hasSkeleton = false;
      griffin.traverse((child) => {
        if (child.isMesh) {
          meshCount++;
          console.log('🦅 Found griffin mesh:', child.name, 'with', child.geometry.attributes.position.count, 'vertices');
          
          // Check if mesh has skeleton/bones
          if (child.skeleton) {
            hasSkeleton = true;
            console.log('  - Griffin has skeleton with', child.skeleton.bones.length, 'bones');
          }
        }
      });
      
      console.log(`✅ Griffin model loaded with ${meshCount} meshes, has skeleton: ${hasSkeleton}`);
      
      if (meshCount === 0) {
        throw new Error('Griffin model has no meshes');
      }
      
      // Create a group to hold the griffin
      const griffinGroup = new THREE.Group();
      griffinGroup.name = 'griffinGroup';
      
      // DEBUG: Check the actual size of the griffin model before scaling
      const boundingBox = new THREE.Box3().setFromObject(griffin);
      const griffinSize = boundingBox.getSize(new THREE.Vector3());
      console.log('🦅 Griffin original dimensions:', griffinSize);
      console.log('🦅 Griffin bounding box:', boundingBox.min, 'to', boundingBox.max);
      
      // Calculate proper scale based on actual model dimensions
      const targetHeight = 0.05; // Target height in AR units (same as Burj Khalifa base)
      const actualHeight = griffinSize.y;
      const calculatedScale = targetHeight / actualHeight;
      
      console.log('🦅 Calculated scale:', calculatedScale, 'for target height:', targetHeight);
      
      // Scale and position the griffin - use calculated scale
      griffin.scale.set(calculatedScale, calculatedScale, calculatedScale);
      griffin.position.set(0, 0, 0);
      griffinGroup.add(griffin);
      
      // Position the griffin group to the LEFT side of the Burj Khalifa building
      // Check ALL axes: X (left/right), Y (up/down), Z (forward/back)
      griffinGroup.position.set(-0.15, 0.05, 0.1); // Left side, very close, slightly forward
      
      // Add flying animation data to the griffin group
      griffinGroup.userData.flyingAnimation = {
        time: 0,
        radius: 0.2,        // Flying circle radius around the building
        speed: 0.1,         // Flying speed (much slower - gentle flying)
        heightVariation: 0.05, // How much the griffin goes up and down while flying
        basePosition: new THREE.Vector3(-0.15, 0.05, 0.1), // Store original position
        centerOffset: new THREE.Vector3(0, 0.3, 0) // Center of the flying circle (much higher above the building)
      };
      
      // Set up GLB animation mixer for the griffin
      if (gltf.animations.length > 0) {
        console.log('🦅 Setting up griffin animation mixer...');
        
        // Create animation mixer for the griffin
        const mixer = new THREE.AnimationMixer(griffin);
        
        // Store all available animations
        const animations = {};
        gltf.animations.forEach((clip, index) => {
          const action = mixer.clipAction(clip);
          animations[clip.name] = action;
          console.log(`🦅 Griffin animation ${index}: ${clip.name} (${clip.duration}s) - Action created`);
        });
        
        // Store animations in userData for easy access
        griffin.userData.animations = animations;
        griffin.userData.mixer = mixer;
        griffinGroup.userData.mixer = mixer;
        griffinGroup.userData.animations = animations;
        
        // Store mixer in the griffin's children as well for better accessibility
        griffin.traverse((child) => {
          if (child.isMesh || child.isGroup) {
            child.userData.mixer = mixer;
            child.userData.animations = animations;
          }
        });
        
        // Start with the first available animation
        const firstAnimation = Object.keys(animations)[0];
        if (firstAnimation) {
          animations[firstAnimation].setLoop(THREE.LoopRepeat, Infinity);
          animations[firstAnimation].play();
          griffin.userData.currentAnimation = firstAnimation;
          
          console.log(`🦅 Playing griffin animation: ${firstAnimation}`);
          console.log(`✅ Griffin GLB animations set up successfully!`);
          console.log(`Available griffin animations: ${Object.keys(animations).join(', ')}`);
        }
        
        // Test the mixer immediately
        mixer.update(0.016);
        console.log('✅ Griffin mixer updated successfully, time:', mixer.time);
        
      } else {
        console.log('⚠️ No animations found in griffin_fly GLB file - griffin will be static');
      }
      
      // Ensure all meshes are visible and properly set up
      griffin.traverse((child) => {
        if (child.isMesh) {
          child.visible = true;
          child.frustumCulled = false;
          
          // TEXTURE FIX: DON'T modify ANY material properties
          if (child.material) {
            // Only update the material, don't change any properties
            child.material.needsUpdate = true;
            
            console.log(`Griffin mesh: ${child.name}, Material: ${child.material.type}, Has texture: ${!!child.material.map}`);
          }
        }
      });
      
      // Add soft lighting for the griffin
      const griffinLight = new THREE.AmbientLight(0xffffff, 0.3);
      griffinGroup.add(griffinLight);
      
      console.log('✅ Animated griffin_fly character loaded successfully!');
      console.log('🦅 Flying animation configured:');
      console.log('  - Flying radius:', 0.2, 'units around the building');
      console.log('  - Flying speed:', 0.5, 'rotations per second');
      console.log('  - Height variation:', 0.05, 'units up and down');
      return griffinGroup;
      
    } catch (error) {
      console.error('❌ Failed to load animated griffin_fly character:', error);
      throw error;
    }
  };

  // Create animation marker
  const createAnchorMarker = (position, color = 0xff0000) => {
    // Create pulsing effect container
    const markerGroup = new THREE.Group();
    markerGroup.position.copy(position);
    
    // Main marker sphere
    const geometry = new THREE.SphereGeometry(0.015, 16, 16);
    const material = new THREE.MeshBasicMaterial({ 
      color,
      transparent: true,
      opacity: 0.9
    });
    const marker = new THREE.Mesh(geometry, material);
    markerGroup.add(marker);
    
    // Pulsing outer sphere
    const pulseGeometry = new THREE.SphereGeometry(0.02, 16, 16);
    const pulseMaterial = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.5
    });
    const pulse = new THREE.Mesh(pulseGeometry, pulseMaterial);
    markerGroup.add(pulse);
    
    // Add animation data to the marker group
    markerGroup.userData.animationData = {
      time: Math.random() * Math.PI * 2, // Random start time for variety
      pulse: pulse
    };
    
    anchor.group.add(markerGroup);
    return markerGroup;
  };
  
  // IMPROVED: Create label with better styling and make ONLY the label clickable
  const createLabel = (text, anchorPoint, labelPosition, url) => {
    // Create animated marker at the anchor point
    const marker = createAnchorMarker(anchorPoint, 0xff3366);
    
    // Create canvas for text with higher resolution
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    canvas.width = 512;
    canvas.height = 128;
    
    // Draw background with rounded corners and gradient
    const gradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
    gradient.addColorStop(0, "rgba(40, 40, 40, 0.85)");
    gradient.addColorStop(1, "rgba(20, 20, 20, 0.95)");
    ctx.fillStyle = gradient;
    
    // Rounded rectangle
    const cornerRadius = 15;
    ctx.beginPath();
    ctx.moveTo(cornerRadius, 0);
    ctx.lineTo(canvas.width - cornerRadius, 0);
    ctx.quadraticCurveTo(canvas.width, 0, canvas.width, cornerRadius);
    ctx.lineTo(canvas.width, canvas.height - cornerRadius);
    ctx.quadraticCurveTo(canvas.width, canvas.height, canvas.width - cornerRadius, canvas.height);
    ctx.lineTo(cornerRadius, canvas.height);
    ctx.quadraticCurveTo(0, canvas.height, 0, canvas.height - cornerRadius);
    ctx.lineTo(0, cornerRadius);
    ctx.quadraticCurveTo(0, 0, cornerRadius, 0);
    ctx.closePath();
    ctx.fill();
    
    // Add border
    ctx.strokeStyle = "#ff3366";
    ctx.lineWidth = 4;
    ctx.stroke();
    
    // Add text with shadow for better readability
    ctx.shadowColor = "rgba(0, 0, 0, 0.5)";
    ctx.shadowBlur = 5;
    ctx.shadowOffsetX = 2;
    ctx.shadowOffsetY = 2;
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 32px 'Arial', sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, canvas.width / 2, canvas.height / 2);
    
    // Create texture and material with better filtering
    const texture = new THREE.CanvasTexture(canvas);
    texture.minFilter = THREE.LinearFilter;
    texture.magFilter = THREE.LinearFilter;
    const material = new THREE.MeshBasicMaterial({ 
      map: texture, 
      transparent: true 
    });
    
    // Create the label with appropriate aspect ratio
    const aspectRatio = canvas.width / canvas.height;
    const width = 0.4; // Reduced size for better visibility
    const height = width / aspectRatio;
    
    // SIMPLE FIX: Make the label geometry larger for easier tapping, but keep visual the same
    const labelAspectRatio = canvas.width / canvas.height;
    const visualWidth = 0.4; // Visual size stays the same
    const visualHeight = visualWidth / labelAspectRatio;
    
    // Make the actual clickable geometry 40% larger for easier tapping
    const tapWidth = visualWidth * 1.4;
    const tapHeight = visualHeight * 1.4;
    
    const labelGeometry = new THREE.PlaneGeometry(tapWidth, tapHeight);
    const visibleLabel = new THREE.Mesh(labelGeometry, material);
    visibleLabel.position.copy(labelPosition);
    visibleLabel.position.z = 0.01; // Small z offset to be in front of arrow
    
    // Add data to the visible label
    visibleLabel.userData = {
      url: url,
      originalScale: new THREE.Vector3(1, 1, 1),
      isHovered: false,
      isClickable: true // Flag to identify clickable objects
    };
    
    // Add the visible label to the anchor
    anchor.group.add(visibleLabel);
    
    // IMPORTANT: Add the visible label to clickable meshes
    clickableMeshes.push(visibleLabel);
    
    // Create connecting line
    const lineMaterial = new THREE.MeshBasicMaterial({ 
      color: 0xff3366,
      transparent: true,
      opacity: 0.7
    });
    
    // Create a cylinder instead of a line for better visibility
    const distance = new THREE.Vector3().subVectors(labelPosition, anchorPoint).length();
    const direction = new THREE.Vector3().subVectors(labelPosition, anchorPoint).normalize();
    const arrow = new THREE.ArrowHelper(direction, anchorPoint, distance, 0xff3366, 0.03, 0.02);
    
    anchor.group.add(arrow);
    
    return { label: visibleLabel, marker };
  };
  
  // Create all labels with connecting lines
  const labelObjects = [];
  for (let i = 0; i < anchorPoints.length; i++) {
    const labelObj = createLabel(
      labelTexts[i],
      anchorPoints[i],
      labelPositions[i],
      labelUrls[i]
    );
    labelObjects.push(labelObj);
  }
  
  // ADDED: Load and add Burj Khalifa model to the center of the postcard
  let burjModel = null;
  try {
    burjModel = await loadBurjKhalifaModel();
    
    // FIXED: Center the model perfectly on the postcard, closer to surface
    // Position at exact center of postcard, with lower height
    burjModel.position.set(0, 0.05, 0); // Centered X=0, Y=0.05 above surface (closer), Z=0 center
    
    // Store original values for stability
    burjModel.userData.originalPosition = new THREE.Vector3(0, 0.05, 0);
    burjModel.userData.baseRotation = 0; // For spinning animation
    
    // Add to anchor group
    anchor.group.add(burjModel);
    
    // FIXED: Better rotation animation for AR perspective
    burjModel.userData.animation = {
      rotationSpeed: 0.005  // Slower, more stable rotation
    };
    
    console.log('Burj Khalifa model added - will dynamically adjust to postcard orientation');
  } catch (error) {
    console.error('Failed to load Burj Khalifa model:', error);
  }
  
    try {
        // Load your animated human character
    const human = await loadAnimatedHuman();
    

    
    // Add to anchor group
    anchor.group.add(human);
    
    console.log('Animated human character added - will perform walking animation');
    console.log('Human initial position:', human.position);
    console.log('Human animation data:', human.userData.animation);
    
    // Debug: Check if mixer is accessible
    console.log('🔍 Human mixer accessibility check:');
    console.log('- Human has mixer:', !!human.userData.mixer);
    console.log('- HumanGroup has mixer:', !!human.userData.mixer);
    console.log('- Human children with mixers:', human.children.filter(child => child.userData.mixer).length);
    
    // Verify animation is actually playing
    if (human.userData.mixer) {
      console.log('🎬 Human animation mixer details:');
      console.log('- Mixer time:', human.userData.mixer.time);
      console.log('- Active actions:', human.userData.mixer._actions.length);
      human.userData.mixer._actions.forEach((action, index) => {
        console.log(`  Action ${index}:`, action.getClip().name, 'isRunning:', action.isRunning());
      });
    }
    
    // Load the animated horse character next to the human
    try {
      console.log('🐎 Loading horse character to walk next to human...');
      const horse = await loadAnimatedHorse();
      
      // Add horse to anchor group
      anchor.group.add(horse);
      
      console.log('🐎 Animated horse character added - will walk next to human');
      console.log('Horse position:', horse.position);
      
      // Verify horse animation is working
      if (horse.userData.mixer) {
        console.log('🎬 Horse animation mixer details:');
        console.log('- Horse mixer time:', horse.userData.mixer.time);
        console.log('- Horse active actions:', horse.userData.mixer._actions.length);
        horse.userData.mixer._actions.forEach((action, index) => {
          console.log(`  Horse Action ${index}:`, action.getClip().name, 'isRunning:', action.isRunning());
        });
      }
      
    } catch (error) {
      console.error('❌ Failed to load animated horse character:', error);
      // Don't break the app if horse fails to load
    }
    
    // Load the animated griffin_fly character to the left side of Burj Khalifa
    try {
      console.log('🦅 Loading griffin_fly character to the left side of Burj Khalifa...');
      const griffin = await loadAnimatedGriffin();
      
      // Add griffin to anchor group
      anchor.group.add(griffin);
      
      console.log('🦅 Animated griffin_fly character added - will fly to the left of Burj Khalifa');
      console.log('Griffin position:', griffin.position);
      
      // Verify griffin animation is working
      if (griffin.userData.mixer) {
        console.log('🎬 Griffin animation mixer details:');
        console.log('- Griffin mixer time:', griffin.userData.mixer.time);
        console.log('- Griffin active actions:', griffin.userData.mixer._actions.length);
        griffin.userData.mixer._actions.forEach((action, index) => {
          console.log(`  Griffin Action ${index}:`, action.getClip().name, 'isRunning:', action.isRunning());
        });
      }
      
    } catch (error) {
      console.error('❌ Failed to load animated griffin_fly character:', error);
      // Don't break the app if griffin fails to load
    }
    
  } catch (error) {
      console.error('Failed to load animated human character:', error);
  }
  

  
  // IMPROVED: Add window resize handler with debouncing and better perspective
  let resizeTimeout;
  window.addEventListener("resize", () => {
    clearTimeout(resizeTimeout);
    resizeTimeout = setTimeout(() => {
      const width = window.innerWidth;
      const height = window.innerHeight;
      
      // FIXED: Better camera perspective handling on resize
      camera.aspect = width / height;
      camera.fov = 60; // Maintain consistent FOV
      camera.near = 0.01; // Keep AR-optimized near plane
      camera.far = 1000; // Keep AR-optimized far plane
      camera.updateProjectionMatrix();
      
      // Update renderer size and pixel ratio for better quality
      renderer.setSize(width, height);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2)); // Cap pixel ratio for performance
    }, 200);
  });
  
  // SIMPLIFIED: Better interaction handling
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  
  // Debug log function
  const logDebug = (message) => {
    if (DEBUG_MODE) {
      console.log(message);
    }
  };
  
  // Simplified URL handler
  const handleLabelClick = (url) => {
    logDebug("Opening URL: " + url);
    
    try {
      // Simple and reliable method
      window.open(url, '_blank', 'noopener,noreferrer');
    } catch (e) {
      logDebug("Error opening URL: " + e.message);
      // Fallback
      window.location.href = url;
    }
  };
  
  // Simplified click/tap handler
  const handleClick = (event) => {
    event.preventDefault();
    
    // Get coordinates
    let clientX, clientY;
    
    if (event.type === 'touchend' && event.changedTouches) {
      clientX = event.changedTouches[0].clientX;
      clientY = event.changedTouches[0].clientY;
    } else if (event.type === 'click') {
      clientX = event.clientX;
      clientY = event.clientY;
    } else {
      return;
    }
    
    // Convert to normalized device coordinates
    pointer.x = (clientX / window.innerWidth) * 2 - 1;
    pointer.y = -(clientY / window.innerHeight) * 2 + 1;
    
    // Raycast to find intersections
    raycaster.setFromCamera(pointer, camera);
    const intersects = raycaster.intersectObjects(clickableMeshes);
    
    if (intersects.length > 0) {
      const clickedObject = intersects[0].object;
      
      if (clickedObject.userData.url && clickedObject.userData.isClickable) {
        // Subtle tap feedback animation
        clickedObject.scale.set(1.05, 1.05, 1.05);
        setTimeout(() => {
          clickedObject.scale.set(0.98, 0.98, 0.98);
          setTimeout(() => {
            clickedObject.scale.set(1, 1, 1);
          }, 100);
        }, 100);
        
        // Open URL
        handleLabelClick(clickedObject.userData.url);
        
        logDebug("Clicked label: " + clickedObject.userData.url);
      }
    }
  };
  
  // Get container and set up simplified event listeners
  const arContainer = document.querySelector("#ar-container");
  
  // Add both touch and click events (browser will use appropriate one)
  arContainer.addEventListener("click", handleClick, { passive: false });
  arContainer.addEventListener("touchend", handleClick, { passive: false });
  
  // Create debug panel if needed
  if (DEBUG_MODE) {
    const debugPanel = document.createElement("div");
    debugPanel.style.position = "absolute";
    debugPanel.style.top = "10px";
    debugPanel.style.right = "10px";
    debugPanel.style.width = "250px";
    debugPanel.style.maxHeight = "30%";
    debugPanel.style.backgroundColor = "rgba(0,0,0,0.7)";
    debugPanel.style.color = "white";
    debugPanel.style.padding = "10px";
    debugPanel.style.fontFamily = "monospace";
    debugPanel.style.fontSize = "12px";
    debugPanel.style.zIndex = "1000";
    debugPanel.style.overflowY = "auto";
    debugPanel.style.borderRadius = "5px";
    debugPanel.innerHTML = "<div>Debug Messages:</div>";
    debugPanel.id = "debug-panel";
    arContainer.appendChild(debugPanel);
  }

  // SIMPLE: Create clean, minimal scanning UI
  function createScanningUI() {
    const scanningUI = document.createElement('div');
    scanningUI.id = 'scanning-ui';
    scanningUI.style.position = 'absolute';
    scanningUI.style.top = '0';
    scanningUI.style.left = '0';
    scanningUI.style.width = '100%';
    scanningUI.style.height = '100%';
    scanningUI.style.display = 'flex';
    scanningUI.style.flexDirection = 'column';
    scanningUI.style.justifyContent = 'center';
    scanningUI.style.alignItems = 'center';
    scanningUI.style.backgroundColor = 'rgba(0, 0, 0, 0.5)';
    scanningUI.style.zIndex = '1000';
    
    // Create simple scan frame
    const scanFrame = document.createElement('div');
    scanFrame.style.width = '90%';
    scanFrame.style.maxWidth = '600px';
    scanFrame.style.aspectRatio = '1/1';
    scanFrame.style.position = 'relative';
    scanFrame.style.borderRadius = '20px';
    scanFrame.style.border = '3px solid #1a73e8';
    scanFrame.style.boxShadow = '0 0 20px rgba(26, 115, 232, 0.5)';
    
    // Add simple corner brackets
    const corners = [];
    for (let i = 0; i < 4; i++) {
      const corner = document.createElement('div');
      corner.style.position = 'absolute';
      corner.style.width = '40px';
      corner.style.height = '40px';
      corner.style.borderColor = '#1a73e8';
      corner.style.borderWidth = '3px';
      
      switch(i) {
        case 0: // Top-left
          corner.style.top = '-3px';
          corner.style.left = '-3px';
          corner.style.borderTop = '3px solid #1a73e8';
          corner.style.borderLeft = '3px solid #1a73e8';
          break;
        case 1: // Top-right
          corner.style.top = '-3px';
          corner.style.right = '-3px';
          corner.style.borderTop = '3px solid #1a73e8';
          corner.style.borderRight = '3px solid #1a73e8';
          break;
        case 2: // Bottom-left
          corner.style.bottom = '-3px';
          corner.style.left = '-3px';
          corner.style.borderBottom = '3px solid #1a73e8';
          corner.style.borderLeft = '3px solid #1a73e8';
          break;
        case 3: // Bottom-right
          corner.style.bottom = '-3px';
          corner.style.right = '-3px';
          corner.style.borderBottom = '3px solid #1a73e8';
          corner.style.borderRight = '3px solid #1a73e8';
          break;
      }
      
      scanFrame.appendChild(corner);
      corners.push(corner);
    }
    
    // Add simple scan line
    const scanLine = document.createElement('div');
    scanLine.style.position = 'absolute';
    scanLine.style.left = '0';
    scanLine.style.top = '10%';
    scanLine.style.width = '100%';
    scanLine.style.height = '4px';
    scanLine.style.backgroundColor = '#1a73e8';
    scanLine.style.animation = 'scanline 2s ease-in-out infinite';
    scanFrame.appendChild(scanLine);
    
    // Add simple instruction text
    const instructionText = document.createElement('div');
    instructionText.textContent = 'Point camera at a Dubai postcard';
    instructionText.style.color = 'white';
    instructionText.style.fontSize = '24px';
    instructionText.style.fontFamily = "'Segoe UI', Arial, sans-serif";
    instructionText.style.marginTop = '20px';
    instructionText.style.textAlign = 'center';
    instructionText.style.maxWidth = '90%';
    instructionText.style.textShadow = '0 1px 3px rgba(0,0,0,0.7)';
    
    // Add simple CSS animation
    const styleElement = document.createElement('style');
    styleElement.textContent = `
      @keyframes scanline {
        0% {
          top: 10%;
        }
        50% {
          top: 90%;
        }
        100% {
          top: 10%;
        }
      }
    `;
    document.head.appendChild(styleElement);
    
    // Add all elements to the UI
    scanningUI.appendChild(scanFrame);
    scanningUI.appendChild(instructionText);
    
    const arContainer = document.querySelector("#ar-container");
    arContainer.appendChild(scanningUI);
    
    return scanningUI;
  }
  


  // Create a simple instruction element that appears after detection
  const createInstructionsElement = () => {
    const instructionsEl = document.createElement("div");
    instructionsEl.id = "ar-instructions";
    instructionsEl.style.position = "absolute";
    instructionsEl.style.bottom = "20px";
    instructionsEl.style.left = "0";
    instructionsEl.style.right = "0";
    instructionsEl.style.textAlign = "center";
    instructionsEl.style.color = "white";
    instructionsEl.style.backgroundColor = "rgba(0,0,0,0.8)";
    instructionsEl.style.padding = "15px";
    instructionsEl.style.fontFamily = "'Segoe UI', Arial, sans-serif";
    instructionsEl.style.fontSize = "16px";
    instructionsEl.style.zIndex = "999";
    instructionsEl.style.borderRadius = "10px";
    instructionsEl.style.margin = "0 auto";
    instructionsEl.style.maxWidth = "90%";
    instructionsEl.style.width = "400px";
    instructionsEl.style.boxShadow = "0 4px 8px rgba(0,0,0,0.3)";
    instructionsEl.innerHTML = "Tap on labels to learn more • Check out the Burj Khalifa model!";
    
    // Start with instructions hidden
    instructionsEl.style.opacity = "0";
    instructionsEl.style.transition = "opacity 0.5s ease-out";
    
    // Add the element to the container
    arContainer.appendChild(instructionsEl);
    
    return instructionsEl;
  };
  
  const instructionsEl = createInstructionsElement();
  
  // Start AR experience
  try {
    // Reference to the scanning UI
    const scanningUI = document.getElementById('scanning-ui');
    
    // Listen for target found event
    anchor.onTargetFound = () => {
      // Hide scanning UI with fade animation
      scanningUI.style.opacity = "0";
      scanningUI.style.transition = "opacity 0.5s ease-out";
      setTimeout(() => {
        scanningUI.style.display = "none";
      }, 500);
      
      // SIMPLE: Animate Burj Khalifa to appear when target is found
      if (burjModel) {
        // Set initial scale to very small
        burjModel.scale.set(0.01, 0.01, 0.01);
          
        // Create simple grow animation
        const duration = 1000;
        const startTime = Date.now();
        const targetScale = 1.0;
          
        const growAnimation = () => {
          const elapsed = Date.now() - startTime;
          const progress = Math.min(elapsed / duration, 1);
            
          // Simple ease-out formula
          const easeOutProgress = 1 - Math.pow(1 - progress, 3);
            
          // Set scale based on progress
          burjModel.scale.set(
            targetScale * easeOutProgress,
            targetScale * easeOutProgress,
            targetScale * easeOutProgress
          );
            
          // Reset position to original
          if (burjModel.userData.originalPosition) {
            burjModel.position.copy(burjModel.userData.originalPosition);
          }
            
          // Continue animation if not complete
          if (progress < 1) {
            requestAnimationFrame(growAnimation);
          }
        };
          
        // Start growth animation
        growAnimation();
      }
      
      // Show instructions
      setTimeout(() => {
        instructionsEl.style.opacity = "1";
        
        // Hide instructions after some time
        setTimeout(() => {
          instructionsEl.style.opacity = "0";
          
          // Remove from DOM after fade out
          setTimeout(() => {
            if (instructionsEl.parentNode) {
              instructionsEl.parentNode.removeChild(instructionsEl);
            }
          }, 500);
        }, 5000); // Show instructions for 5 seconds
      }, 1000); // Wait 1 second before showing instructions
    };
    
    // Handle target lost event
    anchor.onTargetLost = () => {
      // Show scanning UI again
      scanningUI.style.display = "flex";
      setTimeout(() => {
        scanningUI.style.opacity = "1";
      }, 10);
    };
    
    // Animation loop
    const clock = new THREE.Clock();
    
    // Start tracking and rendering
    await mindarThree.start();
    
    // Animation loop
    renderer.setAnimationLoop(() => {
      // CRITICAL: Call getDelta() ONCE per frame
      const deltaTime = clock.getDelta();
      
      // Update GLB animation mixers for character skeletal animations
      const mixersUpdated = [];
      
      const updateCharacterMixers = (object) => {
        if (object.userData && object.userData.mixer) {
          // Avoid duplicate updates
          if (!mixersUpdated.includes(object.userData.mixer)) {
            object.userData.mixer.update(deltaTime);
            mixersUpdated.push(object.userData.mixer);
          }
        }
        
        if (object.children) {
          object.children.forEach(child => updateCharacterMixers(child));
        }
      };
      
      // Update all character mixers (human, horse, and griffin)
      updateCharacterMixers(anchor.group);
      
      // KEEP BUILDING ANIMATION EXACTLY AS IT IS:
      if (burjModel && burjModel.userData.animation) {
        if (burjModel.userData.originalPosition) {
          burjModel.position.copy(burjModel.userData.originalPosition);
        }
        burjModel.userData.baseRotation += burjModel.userData.animation.rotationSpeed;
        burjModel.rotation.y = burjModel.userData.baseRotation;
        burjModel.rotation.x = 0;
        burjModel.rotation.z = 0;
      }
      
      // NEW: Griffin flying animation around the building
      anchor.group.traverse((child) => {
        if (child.name === 'griffinGroup' && child.userData.flyingAnimation) {
          const flyingData = child.userData.flyingAnimation;
          
          // Update flying time
          flyingData.time += deltaTime;
          
          // Calculate flying position in a circle around the building
          const angle = flyingData.time * flyingData.speed * Math.PI * 2;
          const x = Math.cos(angle) * flyingData.radius;
          const z = Math.sin(angle) * flyingData.radius;
          
          // Add height variation (up and down movement)
          const heightVariation = Math.sin(flyingData.time * flyingData.speed * 4) * flyingData.heightVariation;
          
          // Set the griffin position relative to the building center
          child.position.x = flyingData.centerOffset.x + x;
          child.position.y = flyingData.centerOffset.y + heightVariation;
          child.position.z = flyingData.centerOffset.z + z;
          
          // Make the griffin face the direction it's flying
          // Use a moderate rotation factor to face forward without weird spinning
          const rotationFactor = 0.6; // Moderate rotation factor - faces forward but doesn't spin wildly
          child.rotation.y = (angle + Math.PI) * rotationFactor; // Natural rotation to face flying direction
          
          // Add a slight tilt for more realistic flying
          child.rotation.z = Math.sin(flyingData.time * flyingData.speed * 2) * 0.1;
        }
        
        // NEW: Horse extremely slow circular walking with no gliding
        if (child.name === 'horseGroup' && child.userData.walkingAnimation) {
          const walkingData = child.userData.walkingAnimation;
          
          // Update walking time
          walkingData.time += deltaTime;
          
          // Calculate walking position in a circle around the building
          const angle = walkingData.time * walkingData.speed * Math.PI * 2;
          const x = Math.cos(angle) * walkingData.radius;
          const z = Math.sin(angle) * walkingData.radius;
          
          // Set the horse position relative to the building center
          child.position.x = walkingData.centerOffset.x + x;
          child.position.z = walkingData.centerOffset.z + z;
          
          // Add extremely slow, realistic walking bounce
          const stepBounce = Math.sin(walkingData.time * walkingData.speed * 2) * walkingData.stepHeight;
          child.position.y = walkingData.baseY + stepBounce;
          
          // Make the horse face the direction it's walking
          child.rotation.y = angle; // Face the direction of movement (no more backwards)
        }
        
        // NEW: Human walking animation back and forth
        if (child.name === 'humanGroup' && child.userData.walkingAnimation) {
          const walkingData = child.userData.walkingAnimation;
          
          if (walkingData.walking) {
            // Update walking time
            walkingData.time += deltaTime;
            
            // Calculate walking progress (0 to 1)
            const distance = walkingData.endX - walkingData.startX;
            const progress = (walkingData.time * walkingData.speed) / distance;
            
            if (progress >= 1) {
              // Human reached the right side, start walking back to left
              walkingData.walking = false;
              walkingData.time = 0;
              child.rotation.y = Math.PI; // Turn around to face left
            } else {
              // Human is walking right
              const currentX = walkingData.startX + (progress * distance);
              child.position.x = currentX;
              
              // Add walking bounce (up and down movement)
              const stepBounce = Math.sin(walkingData.time * walkingData.speed * 8) * walkingData.stepHeight;
              child.position.y = walkingData.baseY + stepBounce;
              
              // Face the direction of walking (right)
              child.rotation.y = 0;
            }
          } else {
            // Human is walking back to the left
            walkingData.time += deltaTime;
            
            const distance = walkingData.endX - walkingData.startX;
            const progress = (walkingData.time * walkingData.speed) / distance;
            
            if (progress >= 1) {
              // Human reached the left side, start walking right again
              walkingData.walking = true;
              walkingData.time = 0;
              child.rotation.y = 0; // Turn around to face right
            } else {
              // Human is walking left
              const currentX = walkingData.endX - (progress * distance);
              child.position.x = currentX;
              
              // Add walking bounce (up and down movement)
              const stepBounce = Math.sin(walkingData.time * walkingData.speed * 8) * walkingData.stepHeight;
              child.position.y = walkingData.baseY + stepBounce;
              
              // Face the direction of walking (left)
              child.rotation.y = Math.PI;
            }
          }
        }
      });
      
      renderer.render(scene, camera);
    });
  } catch (error) {
    console.error("AR initialization error:", error);
    
    // Show error message to user
    const errorDiv = document.createElement("div");
    errorDiv.style.position = "absolute";
    errorDiv.style.top = "50%";
    errorDiv.style.left = "50%";
    errorDiv.style.transform = "translate(-50%, -50%)";
    errorDiv.style.backgroundColor = "rgba(0, 0, 0, 0.8)";
    errorDiv.style.color = "white";
    errorDiv.style.padding = "20px";
    errorDiv.style.borderRadius = "10px";
    errorDiv.style.textAlign = "center";
    errorDiv.style.zIndex = "2000";
    errorDiv.style.maxWidth = "80%";
    errorDiv.innerHTML = `
      <h3 style="margin-top:0">AR Initialization Failed</h3>
      <p>We couldn't start the AR experience.</p>
      <p>Please ensure:</p>
      <ul style="text-align:left">
        <li>Your device supports WebAR</li>
        <li>You've granted camera permissions</li>
        <li>You're using a modern browser</li>
      </ul>
      <button id="retry-button" style="padding:10px 20px; background:#1a73e8; border:none; color:white; border-radius:5px; margin-top:10px; cursor:pointer">Retry</button>
    `;
    
    document.body.appendChild(errorDiv);
    
    // Allow user to retry
    document.getElementById("retry-button").addEventListener("click", () => {
      window.location.reload();
    });
  }

  // Clean up function to stop AR when page is unloaded
  window.addEventListener("beforeunload", () => {
    if (mindarThree) {
      mindarThree.stop();
    }
  });
  
  // ADD debug function to test after changes:
  window.testCharacterAnimations = () => {
    console.log('=== CHARACTER ANIMATION TEST ===');
    
    anchor.group.traverse(child => {
      if (child.userData.mixer) {
        console.log(`Found animated character: ${child.name || 'unnamed'}`);
        console.log(`- Mixer time: ${child.userData.mixer.time}`);
        console.log(`- Available animations: ${Object.keys(child.userData.animations || {}).join(', ')}`);
        
        child.userData.mixer._actions.forEach(action => {
          console.log(`- ${action.getClip().name}: running=${action.isRunning()}, time=${action.time.toFixed(2)}`);
        });
        
        // Check for textures
        child.traverse(mesh => {
          if (mesh.isMesh && mesh.material?.map) {
            console.log(`- Texture found on ${mesh.name}: ${mesh.material.map.image?.width}x${mesh.material.map.image?.height}`);
          }
        });
      }
    });
    
    // Specific check for griffin character
    const griffinGroup = anchor.group.children.find(child => child.name === 'griffinGroup');
    if (griffinGroup) {
      console.log('🦅 Griffin character found:');
      console.log('- Position:', griffinGroup.position);
      console.log('- Has mixer:', !!griffinGroup.userData.mixer);
      if (griffinGroup.userData.mixer) {
        console.log('- Mixer time:', griffinGroup.userData.mixer.time);
        console.log('- Available animations:', Object.keys(griffinGroup.userData.animations || {}));
      }
    } else {
      console.log('❌ Griffin character not found in scene');
    }
  };
  
  // ADD texture debugging function:
  window.debugTextures = () => {
    console.log('=== TEXTURE DEBUG ===');
    
    anchor.group.traverse(child => {
      if (child.isMesh && child.material) {
        console.log(`Mesh: ${child.name}`);
        console.log(`- Material type: ${child.material.type}`);
        console.log(`- Has diffuse texture: ${!!child.material.map}`);
        console.log(`- Has normal map: ${!!child.material.normalMap}`);
        console.log(`- Material color: #${child.material.color?.getHexString()}`);
        
        if (child.material.map) {
          console.log(`- Texture size: ${child.material.map.image?.width}x${child.material.map.image?.height}`);
          console.log(`- Texture format: ${child.material.map.format}`);
          console.log(`- Texture loaded: ${!!child.material.map.image}`);
        }
      }
    });
  };
});
