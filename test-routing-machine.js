const puppeteer = require('puppeteer');
(async () => {
    const browser = await puppeteer.launch();
    const page = await browser.newPage();
    await page.goto('file:///Users/ashmitsaini/Library/Mobile%20Documents/com~apple~CloudDocs/E-waste%20project/index.html');
    
    // Login as Customer
    await page.select('#login-role', 'customer');
    await page.click('button[type="submit"]');
    await page.waitForSelector('#schedule-view.active-view');
    
    // Add Pickups
    await page.type('#pickup-address', 'Punjab Engineering College, Sector 12, Chandigarh');
    await page.click('#pickup-form button[type="submit"]');
    await new Promise(r => setTimeout(r, 2500)); 

    await page.type('#pickup-address', 'Elante Mall, Chandigarh');
    await page.click('#pickup-form button[type="submit"]');
    await new Promise(r => setTimeout(r, 2500)); 
    
    // Admin Login
    await page.click('#btn-logout');
    await page.waitForSelector('#auth-overlay', {visible: true});
    
    await page.select('#login-role', 'admin');
    await page.click('button[type="submit"]');
    
    await page.evaluate(() => {
        document.querySelector('li[data-view="routes-view"]').click();
    });
    await page.waitForSelector('#routes-view.active-view');
    await new Promise(r => setTimeout(r, 1000));
    
    await page.click('#btn-optimize');
    await new Promise(r => setTimeout(r, 5000)); // wait for OSRM API response to draw the route
    
    // Check if the routing machine container was added to the DOM implicitly
    const hasRouting = await page.evaluate(() => {
        return !!document.querySelector('.leaflet-routing-container');
    });
    console.log("Routing Control Injected:", hasRouting);
    
    await browser.close();
})();
