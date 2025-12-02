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
