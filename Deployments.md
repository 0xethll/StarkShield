# Deposit verifier

## build

```bash
scarb build
```

## Declare

```bash
sncast declare --contract-name UltraStarknetZKHonkVerifier
```

Success: Declaration completed

Class Hash:       0xecef20361d69bb87dd59e461b4893ef035d763a4e74d28b09a7281537e09e0
Transaction Hash: 0x2cc1b527e267c2c4e26981303b8f2347c40073a8b523f6556fded746199f83a

## Deploy

```bash
sncast invoke \
  --contract-address 0x041a78e741e5af2fec34b695679bc6891742439f7afb8484ecd7766661ad02bf \
  --function "deployContract" \
  --calldata 0xecef20361d69bb87dd59e461b4893ef035d763a4e74d28b09a7281537e09e0 0x0 0x0 0x0
```

Success: Invoke completed

Transaction Hash: 0x0290e4911d8ee4f98014b0de4d12223e405a99bc50ec5ec1b2a98efa5ce2ad33

To see invocation details, visit:
transaction: https://sepolia.starkscan.co/tx/0x0290e4911d8ee4f98014b0de4d12223e405a99bc50ec5ec1b2a98efa5ce2ad33

*Address: 0x78c1db86b0b36d75992d900bb8486dae1bf3158de4fbe896151d66951e0a775*


# Transfer verifier

## Declare

Class Hash:       0x282cc70beadd7a50a47bdc596975d02e580e03af43a11590f93808e6dbcbe94
Transaction Hash: 0x6da0789b9609f6a9b50cad24376752cabb56bae7a66646e88d55639c17864d4

## Deploy

```bash
sncast invoke \
  --contract-address 0x041a78e741e5af2fec34b695679bc6891742439f7afb8484ecd7766661ad02bf \
  --function "deployContract" \
  --calldata 0x282cc70beadd7a50a47bdc596975d02e580e03af43a11590f93808e6dbcbe94 0x0 0x0 0x0
Success: Invoke completed

Transaction Hash: 0x02e21d4eb1c131beaf27fb8b079652121aec57734e8ba6d6e5c0367d7772648b
```

*Address: 0x4d57f815c710b32ad5be4f9ec30cc78da9fd83053eadbf8585fdff485b99685*

# Mock Token

```bash
sncast declare --contract-name MockERC20

Class Hash:       0xe734d755cf6942f27371eef7f82c863b2ccc212bcf6e45db0cad8685454630
Transaction Hash: 0x18576a78fd7c876261763e8c89736eac3dd099c91580f04391d9421f28e3791

sncast --account ztarknet deploy --class-hash 0xe734d755cf6942f27371eef7f82c863b2ccc212bcf6e45db0cad8685454630 --arguments '<recipient: ContractAddress>, <owner: ContractAddress>' --url https://ztarknet-madara.d.karnot.xyz

```

```bash
sncast --account ztarknet deploy --class-hash 0xe734d755cf6942f27371eef7f82c863b2ccc212bcf6e45db0cad8685454630 --arguments '0x0178d00a02fd6c8adf2c187b9e43fc95f00344ca26bb7b3025ee4047d18f2516, 0x0178d00a02fd6c8adf2c187b9e43fc95f00344ca26bb7b3025ee4047d18f2516'
Success: Deployment completed

Contract Address: 0x05797c036d20e3f1fbcf0af233ad25ead70b924d4a3d48c4bc4bb35584237e06
Transaction Hash: 0x02426aef92e618d0f443b5c8c26ecf14de5120eb66e664014b5c60371f0f3cd1
```

# Privacy Pool

```bash
sncast declare --contract-name PrivacyPool

Class Hash:       0x233a4d187d6c6e0e0149381cb30e050776e649537d91c94bdc209162b5dbe9
Transaction Hash: 0x22db5b56407905bc8efdaf654b168368496b28eee6befd622ad8a4303f5d85a

sncast --account ztarknet deploy --class-hash 0x233a4d187d6c6e0e0149381cb30e050776e649537d91c94bdc209162b5dbe9 --arguments '<token_address: ContractAddress>, <deposit_verifier_address: ContractAddress>, <transfer_verifier_address: ContractAddress>' --url https://ztarknet-madara.d.karnot.xyz

```

```bash
sncast --account ztarknet deploy --class-hash 0x233a4d187d6c6e0e0149381cb30e050776e649537d91c94bdc209162b5dbe9 --arguments '0x05797c036d20e3f1fbcf0af233ad25ead70b924d4a3d48c4bc4bb35584237e06,0x78c1db86b0b36d75992d900bb8486dae1bf3158de4fbe896151d66951e0a775,0x4d57f815c710b32ad5be4f9ec30cc78da9fd83053eadbf8585fdff485b99685'
Success: Deployment completed

Contract Address: 0x007cecf3443e0603160dd1d9b298ada17fb0d09d24f38ff3b8c33adf783b9332
Transaction Hash: 0x027979391e86627f19b86e6a754cf8b4d3031f3afc73ccd126266ac3abe772e8

To see deployment details, visit:
contract: https://sepolia.starkscan.co/contract/0x007cecf3443e0603160dd1d9b298ada17fb0d09d24f38ff3b8c33adf783b9332
transaction: https://sepolia.starkscan.co/tx/0x027979391e86627f19b86e6a754cf8b4d3031f3afc73ccd126266ac3abe772e8
```