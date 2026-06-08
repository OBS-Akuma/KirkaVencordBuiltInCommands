/*
 * Vencord, a Discord client mod
 */

import { ApplicationCommandInputType, ApplicationCommandOptionType, sendBotMessage } from "@api/Commands";
import definePlugin from "@utils/types";
import { UserStore } from "@webpack/common";

interface SkinData {
    "Skin Name": string;
    "Skin Rarity": string;
    "Base Value": string;
    "Obtainable By": string;
    "Type": string;
}

let skinDataCache: SkinData[] | null = null;
let lastFetchTime: number = 0;
const CACHE_DURATION = 5 * 60 * 1000;

const customBotUser = {
    id: "1415346323930218596",
    username: "SmudgyHelper",
    discriminator: "696969",
    avatar: null, 
    bot: true,
};

async function fetchSkinData(): Promise<SkinData[]> {
    const now = Date.now();
    if (skinDataCache && (now - lastFetchTime) < CACHE_DURATION) {
        return skinDataCache;
    }

    try {
        const response = await fetch("https://raw.githubusercontent.com/OBS-Akuma/KirkaSkins/refs/heads/main/BOLT/updatelog.json");
        if (!response.ok) {
            throw new Error(`HTTP ${response.status}`);
        }
        const data: SkinData[] = await response.json();
        skinDataCache = data;
        lastFetchTime = now;
        return data;
    } catch (error) {
        console.error("Fetch failed:", error);
        throw error;
    }
}

export default definePlugin({
    name: "SkinPriceChecker",
    description: "Get skin prices and details from Kirka skins database",
    authors: [
        {
            id: 1169111190824308768n,
            name: "Akuma"
        }
    ],

    commands: [
        {
            inputType: ApplicationCommandInputType.BUILT_IN,
            name: "price",
            description: "Get price and details for a specific skin or item",
            options: [
                {
                    name: "item",
                    description: "The name of the skin or item to look up",
                    type: ApplicationCommandOptionType.STRING,
                    required: true
                }
            ],
            async execute(args, cmdCtx) {
                try {
                    const searchQuery = args[0].value.toLowerCase().trim();
                    
                    const skinData = await fetchSkinData();
                    
                    const matchedSkin = skinData.find(skin => 
                        skin["Skin Name"].toLowerCase().includes(searchQuery)
                    );
                    
                    if (!matchedSkin) {
                        await sendBotMessage(cmdCtx.channel.id, {
                            content: `No skin found matching "${args[0].value}"`,
                            author: customBotUser,
                            ephemeral: true
                        });
                        return;
                    }
                    
                    await sendBotMessage(cmdCtx.channel.id, {
                        content: `**${matchedSkin["Skin Name"]}**\n` +
                                `Base Value: ${matchedSkin["Base Value"]}\n` +
                                `Rarity: ${matchedSkin["Skin Rarity"]}\n` +
                                `Type: ${matchedSkin["Type"]}\n` +
                                `Obtainable By: ${matchedSkin["Obtainable By"]}`,
                        author: customBotUser,
                        ephemeral: true
                    });
                } catch (error) {
                    console.error("Command error:", error);
                    await sendBotMessage(cmdCtx.channel.id, {
                        content: "Error fetching skin data. Please try again later.",
                        author: customBotUser,
                        ephemeral: true
                    });
                }
            }
        }
    ]
});
