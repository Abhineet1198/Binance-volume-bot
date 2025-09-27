import 'dotenv/config';
import { JsonRpcProvider, Wallet, Contract, parseUnits, parseEther, MaxUint256 } from 'ethers';
import { routerAbi, erc20Abi, factoryAbi } from '../config/ABI.js';
import { RPC, PRIVATE_KEY,FACTORY, TOKEN, WBNB, PANCAKE_ROUTER } from '../config/contractInfo.js';

const provider = new JsonRpcProvider(RPC);
const wallet = new Wallet(PRIVATE_KEY, provider);

const router = new Contract(PANCAKE_ROUTER, routerAbi, wallet);
const token = new Contract(TOKEN, erc20Abi, wallet);
const balance = await token.balanceOf(wallet.address);
console.log("Token balance:", balance.toString());

const factory = new Contract(FACTORY, factoryAbi, wallet); // Testnet Factory
const pair = await factory.getPair(TOKEN, WBNB);
console.log("Pair address before:", pair);

if (pair === "0x0000000000000000000000000000000000000000") {
    const tx = await factory.createPair(TOKEN, WBNB);  // now works
    console.log("✅ Pair creation tx sent:", tx.hash);
    const receipt = await tx.wait();
    console.log("✅ Pair added in block:", receipt.blockNumber);
}

async function addLiquidity(tokenAmount, bnbAmount) {
    const decimals = await token.decimals();
    const amountTokenDesired = parseUnits(tokenAmount.toString(), decimals);
    const amountBNBDesired = parseEther(bnbAmount.toString());

    // Approve router to spend tokens
    const allowance = await token.allowance(wallet.address, PANCAKE_ROUTER);
    if (allowance < amountTokenDesired) {
        console.log("Approving router to spend token...");
        const approveTx = await token.approve(PANCAKE_ROUTER, MaxUint256);
        await approveTx.wait();
        console.log("✅ Token approved");
    }

    // Set min amounts (slippage tolerance)
    const amountTokenMin = (amountTokenDesired * 95n) / 100n;
    const amountBNBMin = (amountBNBDesired * 95n) / 100n;


    const deadline = Math.floor(Date.now() / 1000) + 600; // 10 minutes

    try {
        const tx = await router.addLiquidityETH(
            TOKEN,
            amountTokenDesired,
            amountTokenMin,
            amountBNBMin,
            wallet.address,
            deadline,
            { value: amountBNBDesired, gasLimit: 500000 }
        );
        console.log("✅ Liquidity tx sent:", tx.hash);
        const receipt = await tx.wait();
        console.log("✅ Liquidity added in block:", receipt.blockNumber);
    } catch (err) {
        console.error("❌ Add liquidity failed:", err.message);
    }
}



// Example usage
(async () => {
    // Add 1000 tokens + 0.1 BNB liquidity
    await addLiquidity("10000", "0.001");


})();
