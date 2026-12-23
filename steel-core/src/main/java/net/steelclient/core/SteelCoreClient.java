package net.steelclient.core;

import net.fabricmc.api.ClientModInitializer;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

public class SteelCoreClient implements ClientModInitializer {
    public static final String MOD_ID = "steel-core";
    public static final Logger LOGGER = LoggerFactory.getLogger(MOD_ID);

    @Override
    public void onInitializeClient() {
        LOGGER.info("Steel Core initialized for Minecraft 1.21.11.");
    }
}
