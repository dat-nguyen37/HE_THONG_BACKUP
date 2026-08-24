import SshServer from '../../../database/models/SshServer';
import Connection from '../../../database/models/Connection';

/**
 * SSH Repository
 * Database operations cho SshServer
 */
const sshRepository = {
  async findAllByUser(userId: string): Promise<any[]> {
    return SshServer.findAll({
      where: { created_by: userId },
      order: [['createdAt', 'DESC']],
    });
  },

  async findById(id: string): Promise<any | null> {
    return SshServer.findByPk(id);
  },

  async findByIdAndUser(id: string, userId: string): Promise<any | null> {
    return SshServer.findOne({
      where: { id, created_by: userId },
    });
  },

  async create(data: any): Promise<any> {
    return SshServer.create(data);
  },

  async updateStatus(id: string, status: string): Promise<void> {
    await SshServer.update({ status } as any, { where: { id } });
  },

  async updateLastConnected(id: string): Promise<void> {
    await SshServer.update(
      { last_connected_at: new Date() } as any,
      { where: { id } }
    );
  },

  async delete(server: any): Promise<void> {
    await server.destroy();
  },

  // ── Connection queries (for health check) ──────────────────────────────

  async findUserConnections(userId: string): Promise<any[]> {
    return Connection.findAll({
      where: { createdBy: userId },
    });
  },

  async updateConnectionStatus(id: string, status: string, errorMessage?: string): Promise<void> {
    const updateData: any = { status };
    if (errorMessage !== undefined) {
      updateData.errorMessage = errorMessage;
    }
    await Connection.update(updateData, { where: { id } });
  },
};

export default sshRepository;
