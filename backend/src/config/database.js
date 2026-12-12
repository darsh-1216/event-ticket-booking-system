import mongoose from 'mongoose';

const DOH_ENDPOINT = 'https://dns.google/resolve';

const queryDnsOverHttps = async (name, type) => {
  const url = `${DOH_ENDPOINT}?name=${encodeURIComponent(name)}&type=${type}`;
  const response = await fetch(url);

  if (!response.ok) {
    throw new Error(`DNS-over-HTTPS request failed with status ${response.status}`);
  }

  const data = await response.json();
  if (data.Status !== 0 || !Array.isArray(data.Answer)) {
    throw new Error(`DNS-over-HTTPS returned no ${type} records for ${name}`);
  }

  return data.Answer.map((record) => record.data);
};

const resolveSrvToStandardUri = async (srvUri) => {
  const parsed = new URL(srvUri);
  const srvRecords = await queryDnsOverHttps(`_mongodb._tcp.${parsed.hostname}`, 'SRV');

  const hosts = srvRecords.map((entry) => {
    const parts = entry.trim().split(/\s+/);
    const port = parts[2];
    const target = parts[3].replace(/\.$/, '');
    return `${target}:${port}`;
  });

  if (hosts.length === 0) {
    throw new Error(`No SRV hosts found for ${parsed.hostname}`);
  }

  const params = new URLSearchParams();
  try {
    const txtRecords = await queryDnsOverHttps(parsed.hostname, 'TXT');
    for (const rawTxt of txtRecords) {
      const cleaned = rawTxt.replace(/^"|"$/g, '').replace(/"\s*"/g, '');
      const txtParams = new URLSearchParams(cleaned);
      for (const [key, value] of txtParams.entries()) {
        params.set(key, value);
      }
    }
  } catch {
    // TXT records are optional in mongodb+srv URIs
  }

  if (!params.has('tls') && !params.has('ssl')) {
    params.set('tls', 'true');
  }

  for (const [key, value] of parsed.searchParams.entries()) {
    params.set(key, value);
  }

  const credentials = parsed.username
    ? `${parsed.username}${parsed.password ? `:${parsed.password}` : ''}@`
    : '';
  const dbPath = parsed.pathname || '/';
  const query = params.toString();

  return `mongodb://${credentials}${hosts.join(',')}${dbPath}${query ? `?${query}` : ''}`;
};

const connectDatabase = async () => {
  const isTestEnv = process.env.NODE_ENV === 'test';
  const envVarName = isTestEnv ? 'MONGODB_TEST_URI' : 'MONGODB_URI';
  const mongoUri = process.env[envVarName];

  if (!mongoUri) {
    throw new Error(`${envVarName} environment variable is required.`);
  }

  let conn;
  try {
    conn = await mongoose.connect(mongoUri);
  } catch (error) {
    const isSrvDnsFailure =
      mongoUri.startsWith('mongodb+srv://') &&
      error?.code === 'ECONNREFUSED' &&
      (error?.syscall === 'querySrv' || error?.syscall === 'queryTxt');

    if (!isSrvDnsFailure) {
      throw error;
    }

    // Some Windows environments block Node's c-ares UDP SRV queries while HTTPS works.
    const standardUri = await resolveSrvToStandardUri(mongoUri);
    conn = await mongoose.connect(standardUri);
  }

  console.log(
    `MongoDB connected: ${conn.connection.host} (database: ${conn.connection.name})`
  );
  return conn;
};

const disconnectDatabase = async () => {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
};

export { disconnectDatabase };
export default connectDatabase;
