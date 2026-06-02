const express = require('express');
const cors = require('cors');
const odbc = require('odbc');
const https = require('https');
const http = require('http');

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

const CONNECTION_STRING =
    'Driver={SQL Server};' +
    'Server=2003srv;' +
    'Database=Site;' +
    'Uid=sa;' +
    'Pwd=sql410022sql;';

// Extrai o FILE_ID do Google Drive de qualquer formato de URL
function extractGoogleDriveId(url) {
    if (!url) return null;
    const matchOpen = url.match(/[?&]id=([^&]+)/);
    if (matchOpen) return matchOpen[1];
    const matchFile = url.match(/\/d\/([^/]+)/);
    if (matchFile) return matchFile[1];
    return null;
}

let pool = null;

async function getPool() {
    if (!pool) {
        console.log('Conectando ao SQL Server via ODBC...');
        pool = await odbc.pool({
            connectionString: CONNECTION_STRING,
            initialSize: 2,
            maxSize: 10
        });
        console.log('Pool ODBC criado com sucesso!');
    }
    return pool;
}

// Proxy de imagem — busca no Google Drive e retorna como stream para o frontend
app.get('/api/foto', (req, res) => {
    const { id } = req.query;
    if (!id) return res.status(400).json({ error: 'ID não fornecido' });

    const driveUrl = `https://drive.google.com/uc?export=view&id=${id}`;

    const fetchImage = (url, redirects = 0) => {
        if (redirects > 5) return res.status(500).json({ error: 'Muitos redirecionamentos' });

        const lib = url.startsWith('https') ? https : http;
        lib.get(url, {
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
                'Accept': 'image/webp,image/apng,image/*,*/*;q=0.8',
            }
        }, (response) => {
            if (response.statusCode === 301 || response.statusCode === 302) {
                return fetchImage(response.headers.location, redirects + 1);
            }
            if (response.statusCode !== 200) {
                return res.status(response.statusCode).json({ error: `Falha ao buscar imagem: ${response.statusCode}` });
            }

            const contentType = response.headers['content-type'] || 'image/jpeg';
            res.setHeader('Content-Type', contentType);
            res.setHeader('Cache-Control', 'public, max-age=86400');
            response.pipe(res);
        }).on('error', (err) => {
            console.error('Erro ao fazer proxy da imagem:', err.message);
            res.status(500).json({ error: err.message });
        });
    };

    fetchImage(driveUrl);
});

// Rota de saúde
app.get('/api/health', async (req, res) => {
    try {
        const p = await getPool();
        const conn = await p.connect();
        await conn.query('SELECT 1 AS ok');
        await conn.close();
        res.json({ status: 'ok', message: 'Conectado ao banco de dados!' });
    } catch (err) {
        res.status(500).json({ status: 'error', message: err.message });
    }
});

// Rota principal de fichas
app.get('/api/fichas/:contrato', async (req, res) => {
    const contratoId = req.params.contrato;
    console.log(`Buscando formandos para contrato: ${contratoId}`);

    try {
        const p = await getPool();
        const conn = await p.connect();

        const result = await conn.query(`
            SELECT
                dc.CODIGO_CONTRATO,
                c.ID_CLIENTE,
                c.NOME_CLIENTE,
                c.CPFCNPJ_CLIENTE,
                n.NRO_CONTROLE,
                f.NOME,
                f.CPF,
                f.CURSO,
                f.FOTO
            FROM [Site].[dbo].[TAB_FICHAS_DE_IDENTIFICACAO_CARGA] f
            INNER JOIN [SRV_ORIGEM].[stillos].[dbo].[TBL_CLIENTES_DADOS] c
                ON REPLACE(REPLACE(REPLACE(f.CPF,'.',''),'-',''),'/','') COLLATE DATABASE_DEFAULT
                 =
                   REPLACE(REPLACE(REPLACE(c.CPFCNPJ_CLIENTE,'.',''),'-',''),'/','') COLLATE DATABASE_DEFAULT
            INNER JOIN [SRV_ORIGEM].[stillos].[dbo].[TBL_CLIENTE_NRO_CONTROLE] n
                ON c.ID_CLIENTE = n.ID_CLIENTE
            INNER JOIN [SRV_ORIGEM].[stillos].[dbo].[TBL_DEPARA_CONTRATO] dc
                ON n.NRO_CONTROLE = dc.NRO_CONTROLE
            WHERE dc.CODIGO_CONTRATO = '${contratoId.replace(/'/g, "''")}'
        `);

        await conn.close();

        const formandos = result.map(row => {
            const driveId = extractGoogleDriveId(row.FOTO);
            return {
                ...row,
                FOTO_ID: driveId,
                FOTO_URL: driveId ? `http://localhost:3001/api/foto?id=${driveId}` : null,
                NOME_CLIENTE: row.NOME_CLIENTE ? row.NOME_CLIENTE.normalize('NFC') : row.NOME_CLIENTE,
                NOME: row.NOME ? row.NOME.normalize('NFC').trim() : row.NOME
            };
        });

        console.log(`Encontrados ${formandos.length} formandos.`);
        res.json(formandos);
    } catch (err) {
        console.error('Erro na query:', err.message);
        res.status(500).json({ error: err.message });
    }
});

app.listen(PORT, () => {
    console.log(`Servidor rodando na porta ${PORT}`);
    getPool().catch(err => {
        console.error('ERRO AO CRIAR POOL ODBC:', err.message);
    });
});
