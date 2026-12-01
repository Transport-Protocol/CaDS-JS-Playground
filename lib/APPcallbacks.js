var TX_INFO_CADS_APPCALLBacks  = "[INFO CaDS][AppCallbacks] "

var DAY  = 24 * 60 * 60 * 1000;
var YEAR = 365 * DAY;

module.exports = {
    createApplicationServer: function (config) {
        var express = require('express');
        var compression = require('compression');
        var helmet = require('helmet');
        var path = require('path');
        var root = path.resolve(config.workspace);
        var app = express();

        app.disable('x-powered-by');
        app.use(compression());

        // One policy. Angular's JIT compiler needs 'unsafe-eval'; the templates use
        // inline javascript: links and jQuery/Bootstrap come from their CDNs.
        app.use(
            helmet({
                contentSecurityPolicy: {
                    useDefaults: false,
                    directives: {
                        defaultSrc: ["'self'"],
                        frameSrc: ["'self'", "www.youtube.com", "maps.google.com", "www.google.com"],
                        styleSrc: ["'self'", "maxcdn.bootstrapcdn.com", "'unsafe-inline'"],
                        fontSrc: ["'self'", "maxcdn.bootstrapcdn.com"],
                        scriptSrc: ["'self'", "ajax.googleapis.com", "maxcdn.bootstrapcdn.com", "'unsafe-inline'", "'unsafe-eval'"],
                        imgSrc: ["'self'", "data:"],
                        objectSrc: ["'none'"],
                        baseUri: ["'self'"],
                        upgradeInsecureRequests: [],
                    },
                },
            })
        );

        // Only public assets are served; the application directory itself
        // (start.js, package.json, lib/, node_modules/) is not.
        app.use('/dist', express.static(path.join(root, 'dist'), { maxAge: YEAR, immutable: true }));
        ['css', 'images', 'fonts'].forEach(function (dir) {
            app.use('/' + dir, express.static(path.join(root, dir), { maxAge: 7 * DAY }));
        });

        ['robots.txt', 'sitemap.xml'].forEach(function (file) {
            app.get('/' + file, function (req, res) {
                res.set('Cache-Control', 'public, max-age=86400');
                res.sendFile(path.join(root, file));
            });
        });

        // Routing is hash based (/#/about), so the document itself only lives at "/".
        app.get(['/', '/index.html'], function (req, res) {
            res.set('Cache-Control', 'no-cache');
            res.sendFile(path.join(root, 'index.html'));
        });

        app.use(function (req, res) {
            console.info(TX_INFO_CADS_APPCALLBacks + "404 " + req.originalUrl);
            res.status(404).type('text/plain').send('Not Found');
        });

        return app;
    }
}
