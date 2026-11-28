# Pani Puri Simulator - turn-by-turn co-op

## Play the downloaded game
Install Node.js 18+ if needed, then run `node server.js` in this folder (or use start.bat / start.sh). Open http://localhost:3000/ on the host computer. Friends on the same Wi-Fi open the printed network address on their own devices. The game and multiplayer server run locally with no extra packages. For friends elsewhere, host this folder and its WebSocket route at the same public address.

1. Select **Play Co-op with Friends**. Create a room and share its six-character code or invitation link.
2. One person selects **Vendor**; each other player selects **Customer**. The host starts the game; the vendor enters the stall first.
3. Customers wait seated beside the stall. The active customer automatically walks to the counter and orders **one** puri. The vendor prepares it on a serving plate.
4. Aim at the finished plate and press **E** (or tap **Interact**) to pick it up. The plate stays visible in your hands. Walk around the stall to the customer waiting outside; get close and press **E** (or tap **Interact**) to hand it over. Press **Q** to put the plate back on the counter if needed.
5. As soon as the plate is handed over, the next seated customer automatically steps up to order. The previous customer can eat their puri and choose flavour, chickpeas, chutney, masala and an optional note for their next turn while the line moves. Each customer can eat up to six puris or finish earlier.
6. When everyone finishes, the round summary shows everyone's puris and requests. Solo mode, business progress and saved data remain unchanged.

Do not open index.html using `file://`; browsers block module assets. This ZIP includes the complete playable game, 3D assets, fonts, the standalone local multiplayer server, and this guide.