const puppeteer = require('puppeteer');
(async () => {
    const browser = await puppeteer.launch();
    const page = await browser.newPage();
    await page.goto('file:///Users/ashmitsaini/Library/Mobile%20Documents/com~apple~CloudDocs/E-waste%20project/index.html');
    
    // Login
    await page.select('#login-role', 'admin');
    await page.click('button[type="submit"]');
    
    // Wait for the dashboard to render
    await page.waitForSelector('#dashboard-view.active-view');
    await page.waitForSelector('#waste-pie-chart');
    
    // Get the dimensions of the chart
    const box = await page.evaluate(() => {
        const canvas = document.querySelector('#waste-pie-chart');
        return {
            height: canvas.clientHeight,
            width: canvas.clientWidth
        };
    });
    console.log(JSON.stringify(box));
    
    await browser.close();
})();
