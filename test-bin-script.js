const puppeteer = require('puppeteer');
(async () => {
    const browser = await puppeteer.launch();
    const page = await browser.newPage();
    await page.goto('file:///Users/ashmitsaini/Library/Mobile%20Documents/com~apple~CloudDocs/E-waste%20project/index.html');
    
    // Login as Customer
    await page.select('#login-role', 'customer');
    await page.click('button[type="submit"]');
    
    // Wait for customer schedule view
    await page.waitForSelector('#schedule-view.active-view');
    
    // Fill out the address
    await page.type('#pickup-address', 'Sector 17, Chandigarh, India');
    
    // Click Find Nearest Bin
    await page.click('#btn-nearest-bin');
    
    // Wait for the result to show up
    await page.waitForSelector('#nearest-bin-result[style*="display: block"]', { timeout: 10000 });
    
    // Read the text to verify it found a bin
    const binText = await page.$eval('#nearest-bin-details', el => el.textContent);
    console.log("Found bin text:", binText);
    
    // Check the box
    await page.click('#use-dropoff-bin');
    
    // Submit the form
    await page.type('#customer-name', 'Puppeteer Test');
    await page.select('#ewaste-type', 'computers');
    await page.type('#quantity', '5');
    await page.click('#pickup-form button[type="submit"]');
    
    // Wait for success text on button
    await page.waitForFunction(() => {
        const btn = document.querySelector('#pickup-form button[type="submit"]');
        return btn.textContent.includes('Success!');
    }, { timeout: 10000 });
    
    console.log("Form submitted successfully with dropoff bin selected!");
    
    await browser.close();
})();
