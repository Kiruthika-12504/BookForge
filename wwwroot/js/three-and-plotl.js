window.render3DBookShelf = function (data, dotNetRef) {
  if (typeof THREE === 'undefined') {
    console.warn("⏳ Waiting for THREE.js to load...");
    setTimeout(() => window.render3DBookShelf(data, dotNetRef), 300);
    return;
  }

  const container = document.getElementById("book3d-container");
  if (!container) return;

  // remove old canvas if present
  const oldCanvas = container.querySelector("canvas");
  if (oldCanvas) oldCanvas.remove();

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xf5f5f5);

  const aspectRatio = container.clientWidth / container.clientHeight;
  const camera = new THREE.PerspectiveCamera(60, aspectRatio, 0.1, 1000);
  camera.position.z = 6;
  camera.position.y = 0; // slightly lift camera to show bottoms

  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setSize(container.clientWidth, container.clientHeight);
  container.appendChild(renderer.domElement);

  const light = new THREE.AmbientLight(0xffffff, 1.2);
  scene.add(light);

  const geometry = new THREE.BoxGeometry(1, 1.4, 0.3);
  const books = [];
  const shelfWidth = data.length * 1.5;
  const startX = -shelfWidth / 2 + 0.75;

  data.forEach((book, i) => {
    const materials = [
      new THREE.MeshStandardMaterial({ color: 0xdddddd }),
      new THREE.MeshStandardMaterial({ color: 0xcccccc }),
      new THREE.MeshStandardMaterial({ color: 0xeeeeee }),
      new THREE.MeshStandardMaterial({ color: 0xeeeeee }),
      new THREE.MeshStandardMaterial({ map: new THREE.TextureLoader().load(book.cover_url) }),
      new THREE.MeshStandardMaterial({ color: new THREE.Color(`hsl(${(i * 40) % 360}, 50%, 50%)`) }),
    ];

    const cube = new THREE.Mesh(geometry, materials);
    cube.position.x = startX + i * 1.5;
    cube.position.y = 0;
    cube.userData = book;
    scene.add(cube);
    books.push(cube);
  });

  const raycaster = new THREE.Raycaster();
  const mouse = new THREE.Vector2();
  let selectedBookMesh = null;
  let targetCameraX = 0;
  let targetCameraZ = 6;

  function onClick(event) {
    const rect = renderer.domElement.getBoundingClientRect();
    mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

    raycaster.setFromCamera(mouse, camera);
    const intersects = raycaster.intersectObjects(books);

    if (intersects.length > 0) {
      const mesh = intersects[0].object;
      const selected = mesh.userData;

      selectedBookMesh = mesh;
      targetCameraZ = 1.35;
      targetCameraX = mesh.position.x;

      mesh.material.forEach(m => { if (m.color) m.color.offsetHSL(0, 0, 0.2); });
      if (dotNetRef) dotNetRef.invokeMethodAsync("OnBookSelected", selected);
    }
  }

  renderer.domElement.addEventListener("click", onClick);

  function animate() {
    requestAnimationFrame(animate);
    camera.position.x += (targetCameraX - camera.position.x) * 0.05;
    camera.position.z += (targetCameraZ - camera.position.z) * 0.05;
    renderer.render(scene, camera);
  }

  animate();

  window.reset3DView = function () {
    targetCameraX = 0;
    targetCameraZ = 6;
    if (selectedBookMesh) {
      selectedBookMesh.material.forEach(m => {
        if (m.color) m.color.offsetHSL(0, 0, -0.2);
      });
      selectedBookMesh = null;
    }
  };
};

// 📈 Improved Chart Visualization for Contributors (Plotly)
window.renderBookChart = function (contributors, bookTitle) {
  console.log("📊 Rendering 3D Chart for:", bookTitle, contributors);

  const container = document.getElementById("book-treemap");
  if (!container) {
    console.warn("📭 Chart container not yet available — retrying...");
    setTimeout(() => window.renderBookChart(contributors, bookTitle), 300);
    return;
  }

  // Clear any old chart
  container.innerHTML = "";

  if (!contributors || contributors.length === 0) {
    container.innerHTML = "<p class='text-muted p-2'><em>No contributor data available.</em></p>";
    return;
  }

  // Metric selector
  const selector = document.createElement("select");
  selector.className = "form-select mb-2"; // smaller margin
  selector.style.maxWidth = "220px";
  selector.innerHTML = `
    <option value="3d">3D Performance View</option>
    <option value="hours_spent">Hours Spent (Bar)</option>
    <option value="rating">Rating (Bar)</option>
    <option value="contribution">Contribution % (Bar)</option>
  `;
  container.appendChild(selector);

  // Chart area
  const chartDiv = document.createElement("div");
  chartDiv.id = "book-chart";
  chartDiv.style.width = "100%";
  chartDiv.style.height = "450px"; // slightly reduced to prevent bottom clipping
  chartDiv.style.borderRadius = "12px";
  chartDiv.style.overflow = "hidden";
  chartDiv.style.marginTop = "-10px"; // lift a bit
  container.appendChild(chartDiv);

  // --- Function to render charts ---
  const renderChart = (mode) => {
    if (!window.Plotly) {
      console.error("❌ Plotly library not loaded.");
      return;
    }

    let data, layout;

    if (mode === "3d") {
      // 🎯 Interactive 3D Scatter Chart
      data = [{
        x: contributors.map(c => c.member_name),
        y: contributors.map(c => c.hours_spent),
        z: contributors.map(c => c.rating),
        text: contributors.map(c => 
          `${c.member_name}<br>Hours: ${c.hours_spent}<br>Rating: ${c.rating}<br>Contribution: ${c.contribution}%`
        ),
        mode: "markers",
        type: "scatter3d",
        marker: {
          size: 8,
          color: contributors.map(c => c.contribution ?? c.rating ?? c.hours_spent ?? 0),
          colorscale: "Viridis",
          opacity: 0.9,
          colorbar: { title: "Contribution %" }
        }
      }];

      layout = {
        title: `${bookTitle} — 3D Team Performance`,
        scene: {
          xaxis: { title: "Member", tickangle: -20 },
          yaxis: { title: "Hours Spent" },
          zaxis: { title: "Rating" },
           camera: {
    eye: { x: 1.6, y: 1.6, z: 1.6 } // move camera farther away
  }
        },
          margin: { l: 40, r: 40, b: 50, t: 20 }, 
        paper_bgcolor: "#fff",
        plot_bgcolor: "#fff",
      };
    } 
    else {
      // 📊 Standard 2D bar chart for a single metric
      const values = contributors.map(c => c[mode]);
      data = [{
        x: contributors.map(c => c.member_name),
        y: values,
        type: "bar",
        marker: {
          color: values,
          colorscale: "Blues",
          opacity: 0.85,
        },
        text: values.map(v => v ?? 0),
        textposition: "auto",
      }];

      layout = {
        title: `${bookTitle} — ${mode.replace("_", " ")} Overview`,
        xaxis: { title: "Member" },
        yaxis: { title: mode.replace("_", " ").toUpperCase() },
        margin: { t: 40, l: 40, r: 20, b: 80 },
        paper_bgcolor: "#fff",
        plot_bgcolor: "#f8f9fa",
      };
    }

    Plotly.newPlot(chartDiv, data, layout, { responsive: true, displayModeBar: true });
  };

  renderChart("3d");
  selector.addEventListener("change", (e) => renderChart(e.target.value));
};

window.scrollToTeamSection = function () {
  const section = document.getElementById("team-section");
  if (!section) return;

  const targetY = section.getBoundingClientRect().top + window.scrollY - 20; // offset from top
  const startY = window.scrollY;
  const distance = targetY - startY;
  const duration = 700; // adjust for speed (ms)
  const startTime = performance.now();

  // Easing function (smooth deceleration)
  function easeInOutCubic(t) {
    return t < 0.5
      ? 4 * t * t * t
      : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }

  function animateScroll(currentTime) {
    const elapsed = currentTime - startTime;
    const progress = Math.min(elapsed / duration, 1);
    const eased = easeInOutCubic(progress);
    window.scrollTo(0, startY + distance * eased);

    if (elapsed < duration) {
      requestAnimationFrame(animateScroll);
    }
  }

  requestAnimationFrame(animateScroll);
};
