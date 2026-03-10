# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added
- Initial plugin structure
- Webhook endpoint registration
- Signature verification (Verification Token mode)
- Message event handling (im.message)
- Text message sending
- Channel registration

### Planned
- [ ] Message recall event handling
- [ ] Group member change events
- [ ] Card action interaction
- [ ] Media file handling
- [ ] Reply/quote messages

---

## [1.0.0] - 2026-03-10

### Added
- Webhook HTTP endpoint with GET/POST support
- Feishu event signature verification (Verification Token)
- Encrypt key support for encrypted messages
- im.message event parsing
- Text message sending via Feishu API
- Private chat (p2p) support
- Group chat support
- Bot @mention detection
- OpenClaw Channel registration
- Multi-account configuration support
- Basic error handling and logging

### Fixed
- None yet

### Security
- App Secret stored in OpenClaw credentials
- Verification Token stored in OpenClaw credentials
- Encrypt Key stored in OpenClaw credentials

---

## Installation

```bash
openclaw plugins install -l ./openclaw-feishu-webhook
openclaw gateway restart
```

---

## Upgrading

See [Deployment Guide](./docs/deployment.md#7-更新升级) for upgrade instructions.

---

## Migration Guide

### From Official Plugin

This plugin is designed as an alternative to `@openclaw/feishu`:

| Feature | Official Plugin | This Plugin |
|---------|----------------|-------------|
| Connection | WebSocket/Poll | Webhook |
| Setup | Complex | Simple |
| Events | Full | Basic (MVP) |

To migrate:
1. Disable official feishu plugin
2. Enable this plugin
3. Reuse existing App credentials
4. Update Webhook URL in Feishu console

---

## Support

- Documentation: [./docs](./docs)
- Issues: [GitHub Issues](https://github.com/your-org/openclaw-feishu-webhook/issues)
- Discord: [OpenClaw Discord](https://discord.com/invite/clawd)

---

## License

MIT License - see [LICENSE](./LICENSE) for details
