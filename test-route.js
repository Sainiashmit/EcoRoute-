const puppeteer = require('puppeteer');
(async () => {
    const browser = await puppeteer.launch();
    const page = await browser.newPage();
    await page.goto('file:///Users/ashmitsaini/Library/Mobile%20Documents/com~apple~CloudDocs/E-waste%20project/index.html');
    
    // Login as Customer
    await page.select('#login-role', 'customer');
    await page.click('button[type="submit"]');
    await page.waitForSelector('#schedule-view.active-view');
    
    // Add 2 Pickups
    await page.type('#pickup-address', 'Sector 17, Chandigarh');
    await page.click('#pickup-form button[type="submit"]');
    await new Promise(r => setTimeout(r, 2500)); 

    await page.type('#pickup-address', 'Sector 22, Chandigarh');
    await page.click('#pickup-form button[type="submit"]');
    await new Promise(r => setTimeout(r, 2500)); 
    
    // Logout and Login as Admin
    await page.click('#btn-logout');
    await page.waitForSelector('#auth-overlay', {visible: true});
    
    await page.select('#login-role', 'admin');
    await page.click('button[type="submit"]');
    
    // Navigate to routes view
    await page.evaluate(() => {
        document.querySelector('li[data-view="routes-view"]').click();
    });
    await page.waitForSelector('#routes-view.active-view');
    await new Promise(r => setTimeout(r, 1000));
    
    // Click Optimize
    await page.click('#btn-optimize');
    await new Promise(r => setTimeout(r, 1500));
    
    // Check if total stops > 0
    const stops = await page.$eval('#total-stops', el => el.textContent);
    console.log("Total Stops after optimization:", stops);
    
    await browser.close();
})();
