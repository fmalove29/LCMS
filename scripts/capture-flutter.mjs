import {chromium,expect} from '@playwright/test';
import {mkdir} from 'node:fs/promises';
const browser=await chromium.launch({channel:'chrome',headless:true});
const page=await browser.newPage({viewport:{width:390,height:900},deviceScaleFactor:1});
const origin=process.env.FLUTTER_PREVIEW_URL??'http://127.0.0.1:5174';
const errors=[];
page.on('pageerror',error=>errors.push(error.message));
try{
  await mkdir('docs/screenshots',{recursive:true});
  await page.goto(origin,{waitUntil:'domcontentloaded',timeout:90000});
  await page.getByRole('button',{name:'Enable accessibility'}).dispatchEvent('click',{timeout:90000});
  await page.getByText('One system. Every transaction.',{exact:true}).waitFor({timeout:90000});
  await page.screenshot({path:'docs/screenshots/flutter-studio-light-390.png',fullPage:true});
  await page.getByRole('button',{name:'Open customer demo',exact:true}).first().click();
  await page.getByText('Sign in to demo',{exact:true}).first().waitFor();
  await page.screenshot({path:'docs/screenshots/flutter-login-light-390.png',fullPage:true});
  await page.getByRole('button',{name:'Sign in to demo',exact:true}).first().click();
  await page.getByText('Total outstanding balance',{exact:true}).waitFor();
  await page.screenshot({path:'docs/screenshots/flutter-home-light-390.png',fullPage:true});
  for (const mode of ['light','dark']) {
    await page.getByRole('button',{name:'More options',exact:true}).click();
    await page.getByText(mode==='light'?'Light theme':'Dark theme',{exact:true}).click();
    await page.getByRole('tab',{name:'Home',exact:true}).click();
    await page.getByText('Total outstanding balance',{exact:true}).waitFor();
    await page.screenshot({path:`docs/screenshots/flutter-home-${mode}-390.png`});
    await page.getByRole('tab',{name:'My loans',exact:true}).click();
    await page.getByRole('button',{name:/Cash loan LA-2026-000001/}).waitFor();
    await page.screenshot({path:`docs/screenshots/flutter-loans-${mode}-390.png`});
    await page.getByRole('button',{name:/Cash loan LA-2026-000001/}).click();
    await page.getByText('Loan details',{exact:true}).waitFor();
    await page.screenshot({path:`docs/screenshots/flutter-loan-details-${mode}-390.png`});
    await page.getByRole('tab',{name:'Payments',exact:true}).click();
    await page.getByRole('button',{name:/PAY-2026-000/}).first().waitFor();
    await page.screenshot({path:`docs/screenshots/flutter-payments-${mode}-390.png`});
    await page.getByRole('button',{name:/PAY-2026-000/}).first().click();
    await page.getByText('Payment receipt',{exact:true}).waitFor();
    await page.screenshot({path:`docs/screenshots/flutter-receipt-${mode}-390.png`});
    await page.getByRole('tab',{name:'Profile',exact:true}).click();
    await page.getByText('Preferences',{exact:true}).waitFor();
    await page.screenshot({path:`docs/screenshots/flutter-profile-${mode}-390.png`});
  }
  expect(errors).toEqual([]);
  console.log('Flutter login, navigation, both themes, and screenshot review passed.');
}finally{await browser.close();}
