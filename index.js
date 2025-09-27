

import { getTokenPriceInBNB, buyTokenWithBNB, sellTokenForBNB } from "./bot/bot.js";
import { RPC, PRIVATE_KEY,BUY_LOW, BUY_HIGH, SELL_LOW, SELL_HIGH, TRADE_AMOUNT_BNB, TRADE_AMOUNT_TOKEN } from "./config/contractInfo.js";
import { JsonRpcProvider,Wallet } from "ethers";
const provider = new JsonRpcProvider(RPC);

/** 🔹 Main loop */
async function main() {

    setInterval(async () => {
        try {
            const wallet = new Wallet(PRIVATE_KEY, provider);
            console.log("Wallet:", wallet.address);

            const price = await getTokenPriceInBNB();
            console.log(`[${new Date().toISOString()}] Token price: ${price} BNB`);

            if (price >= BUY_LOW && price <= BUY_HIGH) {
                console.log("📈 Buy condition met");
                await buyTokenWithBNB(TRADE_AMOUNT_BNB,wallet);
            } else if (price >= SELL_LOW && price <= SELL_HIGH) {
                console.log("📉 Sell condition met");
                await sellTokenForBNB(TRADE_AMOUNT_TOKEN,wallet);
            } else {
                console.log("⏸ No trade action");
            }
        } catch (err) {
            console.error("Loop error:", err.message);
        }
    }, 15000); // check every 15 seconds
}

main();