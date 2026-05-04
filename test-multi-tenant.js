const puppeteer = require('puppeteer');
(async () => {
    const browser = await puppeteer.launch();
    const page = await browser.newPage();
    await page.goto('file:///Users/ashmitsaini/Library/Mobile%20Documents/com~apple~CloudDocs/E-waste%20project/index.html');
    
    // Clear initial state
    await page.evaluate(() => { localStorage.clear(); });
    await page.reload();
    
    // 1. Customer A logs in and adds a pickup
    await page.type('#login-email', 'customerA@demo.com');
    await page.select('#login-role', 'customer');
    await page.click('button[type="submit"]');
    
    await page.waitForSelector('#schedule-view.active-view');
    await page.type('#pickup-address', 'Sector 10, Chandigarh');
    await page.click('#pickup-form button[type="submit"]');
    await new Promise(r => setTimeout(r, 2500)); 
    
    // 2. Customer A logs out
    await page.click('#btn-logout');
    await page.waitForSelector('#auth-overlay', {visible: true});
    
    // 3. Customer B logs in and adds a pickup
    await page.type('#login-email', 'customerB@demo.com');
    await page.select('#login-role', 'customer');
    await page.click('button[type="submit"]');
    
    await page.waitForSelector('#schedule-view.active-view');
    await page.type('#pickup-address', 'Punjab University, Chandigarh');
    await page.click('#pickup-form button[type="submit"]');
    await new Promise(r => setTimeout(r, 2500)); 
    
    // 4. Customer B logs out
    await page.click('#btn-logout');
    await page.waitForSelector('#auth-overlay', {visible: true});
    
    // 5. Admin logs in
    await page.type('#login-email', 'admin@ecoroute.com');
    await page.select('#login-role', 'admin');
    await page.click('button[type="submit"]');
    
    // 6. Check total stops in Route Optimizer
    await page.evaluate(() => {
        document.querySelector('li[data-view="routes-view"]').click();
    });
    await page.waitForSelector('#routes-view.active-view');
    await new Promise(r => setTimeout(r, 1000));
    
    const stops = await page.$eval('#total-stops', el => el.textContent);
    console.log("Total Stops registered (Should be 2):", stops);
    
    await browser.close();
})();
