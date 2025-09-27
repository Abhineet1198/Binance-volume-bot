import 'dotenv/config';

import { 
    Wallet,
    Contract,
    parseEther,
    parseUnits,
    formatUnits,
    MaxUint256,
} from 'ethers';
import { Provider, TOKEN, WBNB, PANCAKE_ROUTER, SLIPPAGE} from '../config/contractInfo.js';
import { routerAbi, erc20Abi } from '../config/ABI.js';


const router = new Contract(PANCAKE_ROUTER, routerAbi, Provider);
const token = new Contract(TOKEN, erc20Abi, Provider);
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
export async function buyTokenWithBNB(amountBNB,wallet) {
    const router = new Contract(PANCAKE_ROUTER, routerAbi, wallet);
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
}

/** 🔹 Sell token */
export async function sellTokenForBNB(amountToken,wallet) {
    const token = new Contract(TOKEN, erc20Abi, wallet);
    const router = new Contract(PANCAKE_ROUTER, routerAbi, wallet);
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
}

