# ShopSathi (v2.6) — Hinglish Shopping Assistant (Demo)

> **Solo project by:** Manav Singh Chauhan  
> **Live demo (PWA):** [manavsinghchauhan692008-debug.github.io/shopsathi](https://manavsinghchauhan692008-debug.github.io/shopsathi/)  
> **Portfolio:** [manavsinghchauhan692008-debug.github.io](https://manavsinghchauhan692008-debug.github.io/)  
> **Tagline:** *Ek Chat, Saare Stores, Asli Daam.*

[![ShopSathi home screen with the chat on the left and ranked products on the right](assets/screenshot.jpg)](https://manavsinghchauhan692008-debug.github.io/shopsathi/)

*Click the picture to open the live demo.*

## What it is
A web app that helps you choose a product. You type what you want in Hinglish or English, and it compares the options, checks whether the MRP looks inflated, and can fit a cart into your budget.

It runs on a sample catalog of 37 products in 9 categories, modelled on listings from Amazon, Flipkart, Myntra, Ajio, Shopsy and ONDC. Prices, ratings and price history are sample data, not live store data.

## Main features
- **Hinglish chat** that handles spelling mistakes, for example "sneekrs" for sneakers.
- **Product ranking with TOPSIS**, based on five things: match with your request, price, quality, delivery and trust.
- **Fake-sale check** that flags an MRP far above the product's 60-day average price.
- **Rating trust**, so a rating from many reviews counts more than the same rating from a few.
- **Budget cart** that picks products within the amount you set.
- **PWA**, so it can be installed and opened offline after the first visit.

## How it works
- Plain HTML, CSS and JavaScript, with no framework. It runs in the browser and saves data in `localStorage`.
- `catalog.js` has the sample products, `engine.js` has the search, ranking and price logic, and `app.js` has the screens.
