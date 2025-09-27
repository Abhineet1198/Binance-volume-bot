import 'dotenv/config';
import { JsonRpcProvider,getAddress} from 'ethers';
export const RPC = process.env.BSC_RPC ;
export const Provider = new JsonRpcProvider(RPC);
export const PRIVATE_KEY = process.env.PRIVATE_KEY;
export const TOKEN = getAddress(process.env.TOKEN_ADDRESS);
export const WBNB = getAddress("0xae13d989dac2f0debff460ac112a837c89baa7cd");
export const PANCAKE_ROUTER = getAddress("0xD99D1c33F9fC3444f8101754aBC46c52416550D1");
export const FACTORY = getAddress("0x6725F303b657a9451d8BA641348b6761A6CC7a17"); 
export const SLIPPAGE = 0.01; // 1% slippage

// Range settings (BNB per token)
export const BUY_LOW = 0.00001;
export const BUY_HIGH = 0.00005;
export const SELL_LOW = 0.00006;
export const SELL_HIGH = 0.0001;

// Trade sizes
export const TRADE_AMOUNT_BNB = "0.0001"; // BNB to buy
export const TRADE_AMOUNT_TOKEN = "5"; // token amount to sell

