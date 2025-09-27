import 'dotenv/config';
import { 
    JsonRpcProvider,
    Wallet,
    Contract,
    parseEther,
    parseUnits,
    MaxUint256,
} from 'ethers';
import { routerAbi, erc20Abi, factoryAbi, pairAbi } from '../config/ABI.js'; // make sure you import all ABIs
import { RPC, PRIVATE_KEY,FACTORY,TOKEN, WBNB, PANCAKE_ROUTER } from '../config/contractInfo.js';

const provider = new JsonRpcProvider(RPC);
const wallet = new Wallet(PRIVATE_KEY, provider);

// Contracts
const router = new Contract(PANCAKE_ROUTER, routerAbi, wallet);
const token = new Contract(TOKEN, erc20Abi, wallet);
const factory = new Contract(
    FACTORY, // Testnet Factory
    factoryAbi,
    wallet
);

// Get decimals
const DECIMALS = await token.decimals();

// Helper: get pair address
async function getPairAddress() {
    let pair = await factory.getPair(TOKEN, WBNB);
    if (pair === '0x0000000000000000000000000000000000000000') {
        const tx = await factory.createPair(TOKEN, WBNB);
        await tx.wait();
        pair = await factory.getPair(TOKEN, WBNB);
        console.log('✅ Pair created at', pair);
    }
    return pair;
}

// Approve token
async function approveToken(amount) {
    const allowance = await token.allowance(wallet.address, PANCAKE_ROUTER);
    if (allowance < amount) {
        const tx = await token.approve(PANCAKE_ROUTER, MaxUint256);
        await tx.wait();
        console.log('✅ Token approved');
    }
}

// Add liquidity
export async function addLiquidity(amountTokenDesiredBN, amountBNB) {
    const amountTokenDesired = parseUnits(amountTokenDesiredBN.toString(), DECIMALS);
    const amountBNBDesired = parseEther(amountBNB.toString());

    await approveToken(amountTokenDesired);

    const amountTokenMin = (amountTokenDesired * 95n) / 100n; // 5% slippage
    const amountBNBMin = (amountBNBDesired * 95n) / 100n;

    const deadline = Math.floor(Date.now() / 1000) + 600;

    const tx = await router.addLiquidityETH(
        TOKEN,
        amountTokenDesired,
        amountTokenMin,
        amountBNBMin,
        wallet.address,
        deadline,
        { value: amountBNBDesired, gasLimit: 500000 }
    );
    console.log('✅ Liquidity tx sent:', tx.hash);

    const receipt = await tx.wait();
    console.log('✅ Liquidity added in block:', receipt.blockNumber);
}

// Remove liquidity
export async function removeLiquidity(percent = 100) {
    const pairAddress = await getPairAddress();
    const pair = new Contract(pairAddress, pairAbi, wallet);

    // LP token balance
    const lpBalance = await pair.balanceOf(wallet.address);
    const amountLP = lpBalance * BigInt(percent) / 100n;

    if (amountLP === 0n) {
        console.log('❌ No LP tokens to remove');
        return;
    }

    // Approve router to spend LP tokens
    const allowance = await pair.allowance(wallet.address, PANCAKE_ROUTER);
    if (allowance < amountLP) {
        const approveTx = await pair.approve(PANCAKE_ROUTER, MaxUint256);
        await approveTx.wait();
        console.log('✅ LP tokens approved');
    }

    const deadline = Math.floor(Date.now() / 1000) + 600;

    const tx = await router.removeLiquidityETH(
        TOKEN,
        amountLP,
        0n, // amountTokenMin
        0n, // amountETHMin
        wallet.address,
        deadline,
        { gasLimit: 500000 }
    );
    console.log('✅ Liquidity removed tx sent:', tx.hash);
    const receipt = await tx.wait();
    console.log('✅ Liquidity removed added in block:', receipt.blockNumber);
}

// Example usage
(async () => {
    // Add 100 tokens + 0.01 BNB liquidity
    // await addLiquidity(100, 0.01);

    // Remove 50% liquidity
    await removeLiquidity(100);
})();
