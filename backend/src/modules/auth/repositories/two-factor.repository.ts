import TwoFactorConfig from '../../../database/models/TwoFactorConfig';

/**
 * Two-Factor Repository
 * Database operations cho TwoFactorConfig
 */
const twoFactorRepository = {
  async findByUserId(userId: string): Promise<TwoFactorConfig | null> {
    return TwoFactorConfig.findOne({ where: { userId } });
  },

  async findEnabledByUserId(userId: string): Promise<TwoFactorConfig | null> {
    return TwoFactorConfig.findOne({ where: { userId, isEnabled: true } });
  },

  async findOrCreate(
    userId: string,
    defaults: Partial<TwoFactorConfig>
  ): Promise<{ config: TwoFactorConfig; created: boolean }> {
    const [config, created] = await TwoFactorConfig.findOrCreate({
      where: { userId },
      defaults: defaults as any,
    });
    return { config, created };
  },

  async updateConfig(
    config: TwoFactorConfig,
    data: Partial<TwoFactorConfig>
  ): Promise<void> {
    await config.update(data);
  },
};

export default twoFactorRepository;
