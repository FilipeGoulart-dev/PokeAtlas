import React, { useMemo, useRef } from 'react';
import { CommunityApp } from './CommunityApp.jsx';
import { createCommunityApi } from './community-api.mjs';
import meta from './meta.json';
import { getSpaBridge, standaloneLoginBlocked } from './spa-bridge.mjs';

const PUBLIC_ORIGIN = 'https://pokeatlas-community.vercel.app';
// Only catalog and public published feed/detail are allowed over this transport.
// Authentication is provided separately by the reviewed dedicated Worker bridge.
export function createSpaCommunityApi({ fetchImpl = fetch, bridge = null } = {}) {
  return createCommunityApi({
    fetcher(path, options) {
      const target = new URL(path, PUBLIC_ORIGIN);
      if (target.origin !== PUBLIC_ORIGIN ||
          !/^\/api\/community\/v1\/(catalog|builds(?:\/[a-f0-9-]{36})?)$/.test(target.pathname)) {
        throw new Error('COMMUNITY_UNAVAILABLE');
      }
      return fetchImpl(target.href, { ...options, credentials: 'omit', redirect: 'error', referrerPolicy: 'no-referrer' });
    },
    privateTransport: bridge ? (action, args) => bridge.privateTransport(action, args) : null,
    auth: bridge ? bridge.auth : null,
  });
}
export default function CommunityPage({ lang, bridge = getSpaBridge(), initialDetail = null, active = true }) {
  const activeRef = useRef(active);
  activeRef.current = active;
  const api = useMemo(() => createSpaCommunityApi({ bridge, fetchImpl: (...args) => {
    if (!activeRef.current) throw new Error('COMMUNITY_UNAVAILABLE');
    return fetch(...args);
  } }), [bridge]);
  return (
    <div className="community-spa" translate="no">
      <nav aria-label={lang === 'en' ? 'Community information' : 'Informações da comunidade'}>
        <a href={PUBLIC_ORIGIN + '/community/privacy/'} target="_blank" rel="noopener noreferrer">
          {lang === 'en' ? 'Privacy, rules and support' : 'Privacidade, regras e suporte'}
        </a>
      </nav>
      <CommunityApp api={api} meta={meta} initialDetail={initialDetail} loginBlocked={standaloneLoginBlocked()} language={lang === 'en' ? 'en' : 'pt'} />
    </div>
  );
}
