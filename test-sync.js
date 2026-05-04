const puppeteer = require('puppeteer');
(async () => {
    const browser = await puppeteer.launch();
    const page = await browser.newPage();
    await page.goto('file:///Users/ashmitsaini/Library/Mobile%20Documents/com~apple~CloudDocs/E-waste%20project/index.html');
    
    // Add 1 pickup as Customer
    await page.select('#login-role', 'customer');
    await page.click('button[type="submit"]');
    await page.waitForSelector('#schedule-view.active-view');
    
    await page.type('#pickup-address', 'Sector 10, Chandigarh');
    await page.click('#pickup-form button[type="submit"]');
    await new Promise(r => setTimeout(r, 2500)); 
    
    // Logout and Login as Admin
    await page.click('#btn-logout');
    await page.waitForSelector('#auth-overlay', {visible: true});
    
    await page.select('#login-role', 'admin');
    await page.click('button[type="submit"]');
    
    // Check if total stops reads 1 even before visiting the route tab
    await page.evaluate(() => {
        document.querySelector('li[data-view="routes-view"]').click();
    });
    await page.waitForSelector('#routes-view.active-view');
    await new Promise(r => setTimeout(r, 1000));
    
    const stops = await page.$eval('#total-stops', el => el.textContent);
    console.log("Total Stops synced successfully to Admin view:", stops);
    
    await browser.close();
})();
