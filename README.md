# EcoRoute 🌍♻️

EcoRoute is an intelligent E-waste management and routing platform designed to streamline the collection, tracking, and processing of electronic waste. It features role-based access for both customers and administrators, interactive maps, and route optimization for pickup vehicles.

## 🚀 Features

### For Customers
* **Schedule Pickups:** Easily schedule e-waste pickups for different types of electronics (Computers, Phones, Appliances, Batteries).
* **Smart Location:** Use GPS to pinpoint exact pickup locations or search by address.
* **Nearest Drop-off Bins:** Locate the closest e-waste drop-off bins using real-time geocoding (Nominatim API).
* **Track Status:** View the status of scheduled pickups and cancel them if necessary.

### For Administrators
* **Epic Dashboard:** A comprehensive view of all e-waste collection metrics.
* **Interactive Maps:** 
  * **Bins Map:** Monitor the status and fill levels of e-waste bins across the city (using Leaflet.js).
  * **Routes Map:** View scheduled pickups and utilize the built-in Nearest Neighbor routing algorithm to optimize collection routes for trucks.
* **Analytics:** Visualized data (using Chart.js) comparing fixed route distances vs. optimized routes and tracking CO2 emissions saved.
* **Fleet Management:** Monitor vehicle statuses, capacity, and active drivers.

## 🛠️ Technology Stack

* **Frontend:** HTML5, CSS3, Vanilla JavaScript (DOM manipulation, Fetch API)
* **Backend:** Node.js, Express.js
* **Database:** SQLite (sqlite3)
* **Mapping & Geocoding:** Leaflet.js, OpenStreetMap Nominatim API, Leaflet Routing Machine
* **Charting:** Chart.js

## ⚙️ How to Run

1. **Clone the repository** (if you haven't already):
   ```bash
   git clone https://github.com/Sainiashmit/EcoRoute-.git
   cd EcoRoute-
   ```

2. **Install dependencies:**
   Make sure you have [Node.js](https://nodejs.org/) installed, then run:
   ```bash
   npm install
   ```

3. **Start the server:**
   ```bash
   node server.js
   ```

4. **Access the application:**
   Open your browser and navigate to `http://localhost:3000`.

## 🧑‍💻 Usage

* **Login:** You can log in as either a `Customer` or an `Admin`. (This is a mock authentication system for demonstration).
* **Customer Flow:** Schedule a pickup, select your location, or find a drop-off bin.
* **Admin Flow:** View the dashboard, analyze data, and navigate to the 'Routes' tab to hit the **Optimize** button and see the routing algorithm in action.
