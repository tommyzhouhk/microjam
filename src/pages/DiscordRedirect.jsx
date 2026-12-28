import { useEffect } from 'react';
import { DISCORD_INVITE_URL } from '../data/siteInfo';

function DiscordRedirect() {
  useEffect(() => {
    window.location.href = DISCORD_INVITE_URL;
  }, []);

  return null;
}

export default DiscordRedirect;

