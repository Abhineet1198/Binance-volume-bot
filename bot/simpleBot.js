import 'dotenv/config';

import { 
    Wallet,
    Contract,
    parseEther,
    parseUnits,
    formatUnits,
    MaxUint256,
} from 'ethers';
import { Provider,PRIVATE_KEY, TOKEN, WBNB, PANCAKE_ROUTER, SLIPPAGE, BUY_LOW, BUY_HIGH, SELL_LOW, SELL_HIGH, TRADE_AMOUNT_BNB, TRADE_AMOUNT_TOKEN } from '../config/contractInfo.js';
import { routerAbi, erc20Abi } from '../config/ABI.js';

const wallet = new Wallet(PRIVATE_KEY, Provider);

const router = new Contract(PANCAKE_ROUTER, routerAbi, wallet);
const token = new Contract(TOKEN, erc20Abi, wallet);
const DECIMALS = await token.decimals();
if (!DECIMALS) {
    console.error("❌ Failed to fetch token decimals");
    process.exit(1);
}

/** 🔹 Get token price in BNB */
export async function getTokenPriceInBNB() {
    const oneToken = parseUnits("1", DECIMALS);
    const path = [TOKEN, WBNB];
    const amounts = await router.getAmountsOut(oneToken, path);
    return parseFloat(formatUnits(amounts[1], 18));
}

/** 🔹 Buy token */
export async function buyTokenWithBNB(amountBNB) {
    const balanceBNB = await Provider.getBalance(wallet.address);
    const amountInWei = parseEther(amountBNB.toString());
    if (balanceBNB < amountInWei) {
        console.log("❌ Not enough BNB to buy");
        return;
    }

    const path = [WBNB, TOKEN];
    const amountsOut = await router.getAmountsOut(amountInWei, path);
    const amountOutMin = (amountsOut[1] * BigInt(10000 - Math.floor(SLIPPAGE * 10000))) / BigInt(10000);

    const deadline = Math.floor(Date.now() / 1000) + 600;

    const tx = await router.swapExactETHForTokens(
        amountOutMin,
        path,
        wallet.address,
        deadline,
        { value: amountInWei, gasLimit: 400000 }
    );
    console.log("✅ Buy tx sent:", tx.hash);
    await tx.wait();
    console.log("✅ Buy confirmed");
}

/** 🔹 Sell token */
export async function sellTokenForBNB(amountToken) {
    const balance = await token.balanceOf(wallet.address);
    const amountIn = parseUnits(amountToken.toString(), DECIMALS);

    if (balance < amountIn) {
        console.log("❌ Not enough tokens to sell");
        return;
    }

    const allowance = await token.allowance(wallet.address, PANCAKE_ROUTER);
    if (allowance < amountIn) {
        console.log("Approving router...");
        const approveTx = await token.approve(PANCAKE_ROUTER, MaxUint256);
        await approveTx.wait();
        console.log("✅ Approved router");
    }

    const path = [TOKEN, WBNB];
    const amountsOut = await router.getAmountsOut(amountIn, path); 
    const slippageFactor = BigInt(Math.floor((1 - SLIPPAGE) * 10000));
    const amountOutMin = (amountsOut[1] * slippageFactor) / 10000n;
    const deadline = Math.floor(Date.now() / 1000) + 600;

    const tx = await router.swapExactTokensForETH(
        amountIn,
        amountOutMin,
        path,
        wallet.address,
        deadline,
        { gasLimit: 400000 }
    );
    console.log("✅ Sell tx sent:", tx.hash);
    await tx.wait();
    console.log("✅ Sell confirmed");
}

/** 🔹 Main loop */
async function main() {
    console.log("Wallet:", wallet.address);

    setInterval(async () => {
        try {
            const price = await getTokenPriceInBNB();
            console.log(`[${new Date().toISOString()}] Token price: ${price} BNB`);

            if (price >= BUY_LOW && price <= BUY_HIGH) {
                console.log("📈 Buy condition met");
                await buyTokenWithBNB(TRADE_AMOUNT_BNB);
            } else if (price >= SELL_LOW && price <= SELL_HIGH) {
                console.log("📉 Sell condition met");
                await sellTokenForBNB(TRADE_AMOUNT_TOKEN);
            } else {
                console.log("⏸ No trade action");
            }
        } catch (err) {
            console.error("Loop error:", err.message);
        }
    }, 15000); // check every 15 seconds
}

main();
