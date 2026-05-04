// Main Application Logic

document.addEventListener('DOMContentLoaded', () => {
    const API_BASE = 'http://localhost:3000/api';
    // === AUTHENTICATION & GLOBAL STATE ===
    let currentUser = JSON.parse(localStorage.getItem('ecoRouteCurrentUser')) || null;
    let pickups = [];

    let binsMapInitialized = false;
    let routesMapInitialized = false;

    const fetchPickups = async () => {
        try {
            const res = await fetch(`${API_BASE}/pickups`);
            if (res.ok) {
                pickups = await res.json();
                renderCustomerPickups();
                if (routesMapInitialized) renderRoutesView();
                if (currentUser && currentUser.role === 'admin') {
                    const stopsEl = document.getElementById('total-stops');
                    if (stopsEl) stopsEl.textContent = pickups.length;
                }
            }
        } catch (e) {
            console.error('Failed to fetch pickups:', e);
        }
    };

    const authOverlay = document.getElementById('auth-overlay');
    const appContainer = document.getElementById('app-container');
    const loginForm = document.getElementById('login-form');
    const displayUserName = document.getElementById('display-user-name');
    const btnLogout = document.getElementById('btn-logout');

    const updateAuthState = () => {
        if (currentUser) {
            authOverlay.style.display = 'none';
            appContainer.style.display = 'flex';
            displayUserName.textContent = currentUser.email.split('@')[0] + (currentUser.role === 'admin' ? ' (Admin)' : '');
            
            // Role-based Nav
            const adminLinks = document.querySelectorAll('.nav-admin');
            const customerLinks = document.querySelectorAll('.nav-customer');
            
            if (currentUser.role === 'admin') {
                customerLinks.forEach(l => l.style.display = 'none');
                adminLinks.forEach(l => l.style.display = 'flex'); // or block for nav-section
                document.querySelector('.nav-section.nav-admin').style.display = 'block';
                // Trigger Admin default
                document.querySelector('.nav-links li[data-view="dashboard-view"]').click();
            } else {
                adminLinks.forEach(l => l.style.display = 'none');
                customerLinks.forEach(l => l.style.display = 'flex');
                // Trigger Customer default
                document.querySelector('.nav-links li[data-view="schedule-view"]').click();
            }

            fetchPickups();
            renderVehicles(); // Static mock data
        } else {
            authOverlay.style.display = 'flex';
            appContainer.style.display = 'none';
        }
    };

    loginForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const email = document.getElementById('login-email').value;
        const role = document.getElementById('login-role').value;

        try {
            const res = await fetch(`${API_BASE}/login`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, role })
            });
            if (res.ok) {
                currentUser = { email, role };
                localStorage.setItem('ecoRouteCurrentUser', JSON.stringify(currentUser));
                updateAuthState();
                loginForm.reset();
            }
        } catch (e) {
            console.error('Login failed', e);
        }
    });

    btnLogout.addEventListener('click', () => {
        currentUser = null;
        localStorage.removeItem('ecoRouteCurrentUser');
        updateAuthState();
    });

    window.cancelPickup = async (id) => {
        if(confirm("Are you sure you want to cancel this scheduled pickup?")) {
            try {
                const res = await fetch(`${API_BASE}/pickups/${id}`, { method: 'DELETE' });
                if (res.ok) {
                    await fetchPickups();
                    alert("Pickup has been cancelled successfully!");
                }
            } catch (e) {
                console.error('Cancel pickup failed', e);
            }
        }
    };

    // === GEOCODING SERVICE (Nominatim API) ===
    const geocodeAddress = async (address) => {
        try {
            const response = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(address)}`);
            const data = await response.json();
            if (data && data.length > 0) {
                return {
                    lat: parseFloat(data[0].lat),
                    lng: parseFloat(data[0].lon),
                    displayName: data[0].display_name
                };
            }
            return null;
        } catch (error) {
            console.error("Geocoding failed:", error);
            return null;
        }
    };

    // === REVERSE GEOCODING SERVICE (Nominatim API) ===
    const reverseGeocode = async (lat, lng) => {
        try {
            const response = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`);
            const data = await response.json();
            if (data && data.display_name) {
                return data.display_name;
            }
            return null;
        } catch (error) {
            console.error("Reverse geocoding failed:", error);
            return null;
        }
    };

    // === SCHEDULE PICKUP FORM (CUSTOMER VIEW) ===
    const pickupForm = document.getElementById('pickup-form');
    const submitBtn = pickupForm.querySelector('button[type="submit"]');
    
    // Nearest Bin & Exact Location Features
    const btnNearestBin = document.getElementById('btn-nearest-bin');
    const btnUseLocation = document.getElementById('btn-use-location');
    const nearestBinResult = document.getElementById('nearest-bin-result');
    const nearestBinDetails = document.getElementById('nearest-bin-details');
    const useDropoffBin = document.getElementById('use-dropoff-bin');
    let selectedDropoffBin = null;
    let exactCoords = null; // Store exact GPS coordinates

    const addressInput = document.getElementById('pickup-address');
    addressInput.addEventListener('input', () => {
        exactCoords = null; // Reset if the user types manually
    });

    // Exact Location Logic
    btnUseLocation.addEventListener('click', () => {
        if (!navigator.geolocation) {
            alert('Geolocation is not supported by your browser.');
            return;
        }

        const originalText = btnUseLocation.innerHTML;
        btnUseLocation.innerHTML = '<i class="ri-loader-4-line ri-spin"></i>';
        btnUseLocation.disabled = true;

        navigator.geolocation.getCurrentPosition(async (position) => {
            const lat = position.coords.latitude;
            const lng = position.coords.longitude;
            exactCoords = { lat, lng };

            const addressName = await reverseGeocode(lat, lng);
            if (addressName) {
                addressInput.value = addressName;
            } else {
                addressInput.value = `GPS: ${lat.toFixed(5)}, ${lng.toFixed(5)}`;
            }

            btnUseLocation.innerHTML = '<i class="ri-check-line" style="color: var(--success);"></i>';
            setTimeout(() => {
                btnUseLocation.innerHTML = originalText;
                btnUseLocation.disabled = false;
            }, 2000);

        }, (error) => {
            console.error("Geolocation error:", error);
            alert('Unable to retrieve your location. Please check browser permissions.');
            btnUseLocation.innerHTML = originalText;
            btnUseLocation.disabled = false;
        });
    });

    // Nearest Bin Logic
    btnNearestBin.addEventListener('click', async () => {
        const address = document.getElementById('pickup-address').value;
        if (!address) {
            alert('Please enter a pickup address first.');
            return;
        }

        const originalText = btnNearestBin.innerHTML;
        btnNearestBin.innerHTML = '<i class="ri-loader-4-line ri-spin"></i> Finding...';
        btnNearestBin.disabled = true;

        const coords = await geocodeAddress(address);
        
        btnNearestBin.innerHTML = originalText;
        btnNearestBin.disabled = false;

        if (!coords) {
            alert('Could not locate the exact address to find bins. Try adding City and Country.');
            return;
        }

        if (!window.globalActiveBins || window.globalActiveBins.length === 0) {
            alert('No active bins found in the network currently.');
            return;
        }

        // Find nearest bin
        let nearestBin = null;
        let minDistance = Infinity;

        window.globalActiveBins.forEach(bin => {
            const dist = window.calculateDistance ? window.calculateDistance(coords.lat, coords.lng, bin.lat, bin.lng) : 999;
            if (dist < minDistance) {
                minDistance = dist;
                nearestBin = bin;
            }
        });

        if (nearestBin) {
            selectedDropoffBin = nearestBin;
            const distanceText = minDistance < 1 ? `${(minDistance * 1000).toFixed(0)} meters` : `${minDistance.toFixed(2)} km`;
            nearestBinDetails.innerHTML = `<strong>${nearestBin.id}</strong> - ${distanceText} away from your location.<br>Type: ${nearestBin.type} E-Waste`;
            nearestBinResult.style.display = 'block';
            useDropoffBin.checked = false; // reset
        }
    });

    pickupForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const name = document.getElementById('customer-name').value;
        const address = document.getElementById('pickup-address').value;
        const type = document.getElementById('ewaste-type').value;
        const quantity = document.getElementById('quantity').value;
        const instructions = document.getElementById('instructions').value;

        const isDropoff = useDropoffBin.checked && selectedDropoffBin;

        const originalText = submitBtn.innerHTML;
        submitBtn.innerHTML = '<i class="ri-loader-4-line ri-spin"></i> ' + (isDropoff ? 'Confirming...' : 'Locating...');
        submitBtn.disabled = true;

        let coords;
        if (isDropoff) {
            // If they are dropping it off, we use the bin's coordinates, or just the user's geocoded address for records
            coords = await geocodeAddress(address);
        } else {
            if (exactCoords) {
                // Use the precise GPS coordinates obtained from the device
                coords = { lat: exactCoords.lat, lng: exactCoords.lng, displayName: address };
            } else {
                coords = await geocodeAddress(address);
            }
        }

        if (!coords && !isDropoff) {
            alert('Could not locate the exact address. Please try adding more details (City, Country).');
            submitBtn.innerHTML = originalText;
            submitBtn.disabled = false;
            return;
        }

        const newPickup = {
            id: Date.now().toString(),
            userId: currentUser.email,
            name,
            address: isDropoff ? `Drop-off at ${selectedDropoffBin.id} (${address})` : (coords ? coords.displayName || address : address),
            type,
            quantity,
            instructions,
            lat: coords ? parseFloat(coords.lat) : 0,
            lng: coords ? parseFloat(coords.lng) : 0,
            status: isDropoff ? 'Drop-off Pending' : 'Scheduled',
            date: new Date().toLocaleDateString()
        };

        try {
            const res = await fetch(`${API_BASE}/pickups`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(newPickup)
            });
            if (res.ok) {
                await fetchPickups();
            }
        } catch(e) {
            console.error('Schedule pickup failed', e);
        }
        
        pickupForm.reset();
        nearestBinResult.style.display = 'none';
        selectedDropoffBin = null;
        useDropoffBin.checked = false;

        submitBtn.innerHTML = '<i class="ri-check-line"></i> Success!';
        
        setTimeout(() => {
            submitBtn.innerHTML = originalText;
            submitBtn.disabled = false;
        }, 2000);
    });

    const formatEwasteType = (val) => {
        const types = { computers: "Computers & Laptops", phones: "Phones & Tablets", appliances: "Small Appliances", batteries: "Batteries" };
        return types[val] || val;
    };

    const customerPickupsContainer = document.getElementById('customer-pickups');
    const renderCustomerPickups = () => {
        if (!currentUser) return;
        const userPickups = pickups.filter(p => p.userId === currentUser.email);
        if (userPickups.length === 0) {
            customerPickupsContainer.innerHTML = '<p style="color:var(--text-muted)">No pickups scheduled yet.</p>';
            return;
        }
        customerPickupsContainer.innerHTML = userPickups.map(p => `
            <div class="pickup-card">
                <div class="pickup-info">
                    <h4>${formatEwasteType(p.type)} (${p.quantity}kg)</h4>
                    <p><i class="ri-map-pin-line"></i> ${p.address.split(',')[0]} - ${p.date}</p>
                </div>
                <div class="pickup-actions">
                    <div class="pickup-status">${p.status}</div>
                    <button class="btn-cancel" onclick="window.cancelPickup('${p.id}')">
                        <i class="ri-close-circle-line"></i> Cancel
                    </button>
                </div>
            </div>
        `).join('');
    };

    // === VIEW NAVIGATION ===
    const navLinks = document.querySelectorAll('.nav-links li:not(.nav-section)');
    const views = document.querySelectorAll('.view');
    const viewTitle = document.getElementById('view-title');

    navLinks.forEach(link => {
        link.addEventListener('click', () => {
            navLinks.forEach(n => n.classList.remove('active'));
            link.classList.add('active');
            viewTitle.textContent = link.querySelector('span').textContent;

            const targetView = link.getAttribute('data-view');
            views.forEach(view => {
                view.classList.remove('active-view');
                if (view.id === targetView) view.classList.add('active-view');
            });

            // Lazy Load Maps & Charts on tab switch to prevent sizing bugs
            if (targetView === 'dashboard-view') {
                setTimeout(() => renderDashboard(), 100);
            }
            if (targetView === 'analytics-view') {
                setTimeout(() => renderAnalytics(), 100);
            }
            if (targetView === 'bins-map-view') {
                if(!binsMapInitialized) initBinsMap();
                setTimeout(() => binsMap.invalidateSize(), 150);
            }
            if (targetView === 'routes-view') {
                if(!routesMapInitialized) initRoutesMap();
                setTimeout(async () => { 
                    await fetchPickups(); // Always pull latest data when opening this view
                    routesMap.invalidateSize(); 
                    renderRoutesView(); 
                }, 150);
            }
        });
    });

    // ==========================================
    // ADMIN DASHBOARD EPIC IMPLEMENTATION
    // ==========================================

    Chart.defaults.color = '#94a3b8';
    Chart.defaults.font.family = "'Outfit', sans-serif";

    // 1. Dashboard View
    const renderDashboard = () => {
        // Mock Recent Activity
        const tbody = document.getElementById('activity-table');
        tbody.innerHTML = `
            <tr><td colspan="4" style="text-align:center; color:var(--text-muted); padding: 20px;">No recent activity</td></tr>
        `;

        // Pie Chart
        const ctx = document.getElementById('waste-pie-chart');
        if(window.wastePieChart) window.wastePieChart.destroy();
        window.wastePieChart = new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: ['Computers', 'Phones', 'Appliances', 'Batteries'],
                datasets: [{
                    data: [0, 0, 0, 0],
                    backgroundColor: ['#10b981', '#0ea5e9', '#f59e0b', '#ef4444'],
                    borderWidth: 0,
                    hoverOffset: 4
                }]
            },
            options: { cutout: '75%', plugins: { legend: { position: 'bottom' } }, responsive: true, maintainAspectRatio: false }
        });
    };

    // 2. Bins Map View (Chandigarh Sector 17)
    let binsMap;
    const chdCenter = [30.7333, 76.7794];

    // Make Mock Bins Global/Shared
    const generateMockBins = (count) => {
        const bins = [];
        for(let i=0; i<count; i++) {
            // Randomly scatter around Chandigarh 10km radius approx
            const lat = chdCenter[0] + (Math.random() - 0.5) * 0.1;
            const lng = chdCenter[1] + (Math.random() - 0.5) * 0.1;
            const fill = Math.floor(Math.random() * 100);
            const status = fill > 90 ? 'critical' : (fill > 70 ? 'warning' : 'normal');
            bins.push({ id: `BIN-${1000+i}`, lat, lng, fill, status, type: ['General', 'Batteries', 'IT'][Math.floor(Math.random()*3)] });
        }
        return bins;
    };
    
    // Using a shared, static list of bins that both the map and the nearest bin feature can use.
    window.globalActiveBins = generateMockBins(150);

    const initBinsMap = () => {
        binsMap = L.map('bins-map').setView(chdCenter, 13);
        L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
            attribution: '© OpenStreetMap © CARTO',
            maxZoom: 19
        }).addTo(binsMap);

        window.globalActiveBins.forEach(bin => {
            let color = bin.status === 'critical' ? '#ef4444' : (bin.status === 'warning' ? '#f59e0b' : '#10b981');
            const circle = L.circleMarker([bin.lat, bin.lng], {
                radius: 6,
                fillColor: color,
                color: '#fff',
                weight: 1,
                opacity: 0.8,
                fillOpacity: 0.8
            }).addTo(binsMap);

            circle.bindPopup(`
                <div style="font-family:'Outfit'">
                    <h3 style="margin-bottom:4px;color:#0f172a;">${bin.id}</h3>
                    <p style="margin:2px 0;color:#334155;"><strong>Status:</strong> ${bin.status.toUpperCase()}</p>
                    <p style="margin:2px 0;color:#334155;"><strong>Fill Level:</strong> ${bin.fill}%</p>
                    <p style="margin:2px 0;color:#334155;"><strong>Type:</strong> ${bin.type} E-Waste</p>
                </div>
            `);
        });
        binsMapInitialized = true;
    };

    // 3. Routes View
    let routesMap;
    let routingLayer = L.layerGroup();
    let routingControl = null; // Store reference to remove old routes
    let markersLayer = L.layerGroup();
    const routeStopsList = document.getElementById('route-stops');
    const optimizeBtn = document.getElementById('btn-optimize');
    // Clear All Pickups (Admin only)
    appContainer.addEventListener('click', async (e) => {
        // Use event delegation in case the button is re-rendered or targeted inside a child
        const clearBtn = e.target.closest('#btn-clear-all');
        if (clearBtn) {
            if(confirm('Clear all scheduled pickups globally?')) {
                try {
                    const res = await fetch(`${API_BASE}/pickups`, { method: 'DELETE' });
                    if (res.ok) await fetchPickups();
                } catch (e) {
                    console.error('Clear pickups failed', e);
                }
            }
        }
    });

    const initRoutesMap = () => {
        routesMap = L.map('routes-map').setView(chdCenter, 13);
        L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
            attribution: '© OpenStreetMap © CARTO', maxZoom: 19
        }).addTo(routesMap);
        
        routingLayer.addTo(routesMap);
        markersLayer.addTo(routesMap);
        routesMapInitialized = true;
    };

    const renderRoutesView = (optimized = false) => {
        if(!routesMapInitialized) return;
        markersLayer.clearLayers();
        routingLayer.clearLayers();

        if (pickups.length === 0) {
            routeStopsList.innerHTML = `<div class="empty-state"><i class="ri-map-pin-line"></i><p>No scheduled pickups.</p></div>`;
            document.getElementById('total-stops').textContent = '0';
            return;
        }

        let stops = pickups.filter(p => p.status !== 'Drop-off Pending');
        if (stops.length === 0) {
            routeStopsList.innerHTML = `<div class="empty-state"><i class="ri-map-pin-line"></i><p>No valid truck pickups.</p></div>`;
            document.getElementById('total-stops').textContent = '0';
            return;
        }
        
        const depotIcon = L.divIcon({
            className: 'custom-div-icon',
            html: `<div style="background-color:var(--accent); width:20px; height:20px; border-radius:50%; border:3px solid white;"></div>`,
            iconSize: [20, 20]
        });
        
        let depot = { lat: stops[0] ? parseFloat(stops[0].lat) : chdCenter[0], lng: stops[0] ? parseFloat(stops[0].lng) : chdCenter[1] };
        L.marker([depot.lat, depot.lng], {icon: depotIcon}).bindPopup("<b>Depot</b>").addTo(markersLayer);

        if (optimized && stops.length > 0) {
            stops = optimizeRouteNearestNeighbor(depot, stops);
        }

        let routeHtml = '';
        let latlngs = [];

        stops.forEach((p, i) => {
            const displayType = formatEwasteType(p.type);
            routeHtml += `
            <li class="route-item" style="justify-content: space-between; align-items: center;">
                <div style="display:flex; gap:12px; align-items:flex-start;">
                    <div class="stop-number">${i + 1}</div>
                    <div class="stop-details">
                        <h5>${p.name}</h5>
                        <p>${p.address}</p>
                        <div style="margin-top: 4px; font-size: 12px;">
                            <span style="color: var(--primary); font-weight: 500;">${displayType} (${p.quantity}kg)</span>
                            ${p.instructions ? `<p style="color: var(--warning); font-style: italic; margin-top: 2px;">"Note: ${p.instructions}"</p>` : ''}
                        </div>
                    </div>
                </div>
                <button class="btn-cancel" onclick="window.cancelPickup('${p.id}')">
                    <i class="ri-close-circle-line"></i> Cancel
                </button>
            </li>`;

            const icon = L.divIcon({
                className: 'custom-div-icon',
                html: `<div style="background-color:var(--primary); width:24px; height:24px; border-radius:50%; border:2px solid #fff; display:flex; align-items:center; justify-content:center; color:white; font-size:12px; font-weight:bold;">${i + 1}</div>`,
                iconSize: [24, 24]
            });

            const popupContent = `
                <b>Stop ${i+1}:</b> ${p.name}<br>
                <b>Type:</b> ${displayType} (${p.quantity}kg)<br>
                ${p.instructions ? `<b>Instructions:</b> ${p.instructions}` : ''}
            `;

            L.marker([p.lat, p.lng], {icon: icon}).bindPopup(popupContent).addTo(markersLayer);
            latlngs.push(L.latLng(p.lat, p.lng));
        });

        routeStopsList.innerHTML = routeHtml;
        document.getElementById('total-stops').textContent = stops.length;
        
        // Remove previous route if it exists
        if (routingControl) {
            routesMap.removeControl(routingControl);
            routingControl = null;
        }

        if (latlngs.length > 1) {
            // Include depot as start and end
            const waypoints = [L.latLng(depot.lat, depot.lng), ...latlngs, L.latLng(depot.lat, depot.lng)];
            
            routingControl = L.Routing.control({
                waypoints: waypoints,
                routeWhileDragging: false,
                addWaypoints: false,
                show: false, // Hide the turn-by-turn text box
                lineOptions: {
                    styles: [{color: '#10b981', opacity: 0.8, weight: 5}]
                },
                createMarker: () => null // We already created custom markers above, don't let routing machine create default ones
            }).addTo(routesMap);
            
            // Note: fitSelectedRoutes: true is default in L.Routing so it handles the bounding box
        } else if (latlngs.length === 1) {
            routesMap.setView(latlngs[0], 14);
        }
    };

    const optimizeRouteNearestNeighbor = (start, points) => {
        let unvisited = [...points];
        if (unvisited.length === 0) return [];

        let visited = [];
        let current = { lat: parseFloat(start.lat), lng: parseFloat(start.lng) }; 

        while (unvisited.length > 0) {
            let nearestIndex = 0;
            let minDistance = Infinity;

            for (let i = 0; i < unvisited.length; i++) {
                let dist = calculateDistance(current.lat, current.lng, parseFloat(unvisited[i].lat), parseFloat(unvisited[i].lng));
                if (dist < minDistance) {
                    minDistance = dist;
                    nearestIndex = i;
                }
            }

            current = {
                ...unvisited[nearestIndex], 
                lat: parseFloat(unvisited[nearestIndex].lat), 
                lng: parseFloat(unvisited[nearestIndex].lng)
            };
            visited.push(current);
            unvisited.splice(nearestIndex, 1);
        }
        return visited;
    };

    const calculateDistance = (lat1, lon1, lat2, lon2) => {
        const R = 6371;
        const dLat = (lat2 - lat1) * Math.PI / 180;  
        const dLon = (lon2 - lon1) * Math.PI / 180; 
        const a = Math.sin(dLat/2) * Math.sin(dLat/2) + Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.sin(dLon/2) * Math.sin(dLon/2); 
        return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a)); 
    };

    // Make calculateDistance accessible in other scopes (like customer view)
    window.calculateDistance = calculateDistance;

    optimizeBtn.addEventListener('click', () => {
        optimizeBtn.innerHTML = '<i class="ri-loader-4-line ri-spin"></i> Running...';
        optimizeBtn.disabled = true;
        setTimeout(() => {
            renderRoutesView(true);
            optimizeBtn.innerHTML = '<i class="ri-check-line"></i> Optimized';
            setTimeout(() => { optimizeBtn.innerHTML = '<i class="ri-magic-line"></i> Re-Run DVRPTW'; optimizeBtn.disabled = false; }, 2000);
        }, 800);
    });

    // 4. Vehicles View
    const renderVehicles = () => {
        const drivers = ['Rakesh K.', 'Amir S.', 'Gurpreet M.', 'Sandeep Y.'];
        let html = '';
        for(let i=0; i<4; i++) {
            const cap = 0;
            const statusClass = cap > 90 ? 'status-maintenance' : 'status-active';
            const statusText = cap > 90 ? 'Returning' : 'Idle';
            const capFillClass = cap > 80 ? 'high' : (cap > 50 ? 'med' : '');

            html += `
            <tr>
                <td><strong>EV-${300+i}</strong></td>
                <td><div style="display:flex;align-items:center;gap:8px;"><div class="avatar" style="width:28px;height:28px;font-size:14px;"><i class="ri-user-line"></i></div>${drivers[i]}</div></td>
                <td><span class="status-badge ${statusClass}">${statusText}</span></td>
                <td style="width: 200px;">
                    <div style="display:flex;justify-content:space-between;font-size:12px;"><span>${cap}% Full</span><span>3000kg max</span></div>
                    <div class="capacity-bar"><div class="capacity-fill ${capFillClass}" style="width: ${cap}%"></div></div>
                </td>
                <td>Sep ${10+i}, 2026</td>
                <td><button class="btn-secondary" style="padding:6px;font-size:12px;"><i class="ri-message-line"></i> Ping</button></td>
            </tr>`;
        }
        document.getElementById('vehicles-tbody').innerHTML = html;
    };

    // 5. Analytics View
    const renderAnalytics = () => {
        const ctxComp = document.getElementById('comparison-chart');
        if(window.compChart) window.compChart.destroy();
        window.compChart = new Chart(ctxComp, {
            type: 'bar',
            data: {
                labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
                datasets: [
                    { label: 'Fixed Route Distance (km)', data: [0, 0, 0, 0, 0, 0], backgroundColor: 'rgba(51, 65, 85, 0.8)' },
                    { label: 'EPSRO Optimized (km)', data: [0, 0, 0, 0, 0, 0], backgroundColor: '#10b981' }
                ]
            },
            options: { responsive: true, maintainAspectRatio: false, scales: { y: { beginAtZero: true, grid: { color: 'rgba(255,255,255,0.05)' } }, x: { grid: { display: false } } } }
        });

        const ctxCo2 = document.getElementById('co2-chart');
        if(window.co2Chart) window.co2Chart.destroy();
        window.co2Chart = new Chart(ctxCo2, {
            type: 'line',
            data: {
                labels: ['Week 1', 'Week 2', 'Week 3', 'Week 4'],
                datasets: [{ label: 'CO2 Saved (kg)', data: [0, 0, 0, 0], borderColor: '#0ea5e9', backgroundColor: 'rgba(14, 165, 233, 0.1)', fill: true, tension: 0.4 }]
            },
            options: { responsive: true, maintainAspectRatio: false, scales: { y: { grid: { color: 'rgba(255,255,255,0.05)' } } } }
        });
    };

    updateAuthState(); // Init
});
