// ==UserScript==
// @name         Remix Indexer for Discogs
// @namespace    http://tampermonkey.net/
// @version      2026-12-02
// @description  Lists distinct mixes/remixes of a Discogs master release.
// @author       splatert
// @match        https://www.discogs.com/master/*
// @icon         https://www.google.com/s2/favicons?sz=64&domain=discogs.com
// @grant        none
// ==/UserScript==


var authToken = 'YOUR_ACCESS_TOKEN';



function createTable() {

    var header = document.createElement('div');
    header.style.marginBottom = "10px";
    header.style.borderBottom = '1px solid #e5e5e5';
    header.innerHTML = '<span style="font-size: 16px; font-weight: bold;">Mixes/Remixes</span><br><span>Only distinct track titles will be shown.</span>';

    var table = document.createElement('table');
    table.id = 'remix-list';

    var tr = document.createElement('tr');
    tr.innerHTML = '<th style="width: 0;">Cover</th><th>Release</th><th>Track</th><th>Duration</th><th>Year</th><th>Rating</th>';
    
    table.style.display = 'none';
    table.append(tr);

    var tlist = document.getElementById('release-tracklist');
    
    tlist.parentElement.append(header);
    tlist.parentElement.append(table);

    return table;
}


function drawEntry(u, i, r, t, d, y, rate) {
    var table = document.getElementById('remix-list');
    if (table) {

        table.style.tableLayout = 'auto';
        table.style.borderCollapse = 'collapse';


        var url = '';
        var img = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAFAAAABQAgMAAADzfxo+AAAADFBMVEXd3d3FxcWtra2ampo+KaCKAAABH0lEQVR42u2SMU7DQBBFv81KRlBgpDSpwg1yhaFL6Sb3oKTD4jTIVQoKuiziAtyBggIkTIWlbPzRCmSvvSMUlDZPcuGn/3dW2sGBvXnQ5FZxSYueFH+Q7pw8op6caLKK6hllrSUlksbbOKlOv8Q/6lMMuJ/xlvZGwmS66Mq9TBJ4RBCQtfOPJz7ThsljALn/Qpkn+Qo4R3A/4AICM04KBD6Zh0kpy2Lh//pkWskKMC4BTqqye5/tjGdvm69NM6ftzmQNwBmaIhjUOLiJP6DsV2ZZZO0pX/jJdino+JE1XVCHI0DUtgkl4VADeB/I32Q9kHfw2Kvxhj3STqOHI/AaScAiktZGktDX22r1NcYkFKPVnZJUBulQk+3O9Wsc2J9v1IpiyJuEExsAAAAASUVORK5CYII=';
        var rel = 'Untitled'
        var title = 'Untitled Track';
        var dur = '--:--';
        var year = 'NA';
        var rating = '--';


        if (u) {
            url = u;
        }
        if (i) {
            img = i;
        }
        if (r) {
            rel = r;
        }
        if (t) {
            title = t;
        }
        if (d) {
            dur = d;
        }
        if (y) {
            year = y;
        }
        if (rate) {
            rating = rate;
        }


        var tr = document.createElement('tr');
        tr.style.textAlign = 'center';

        tr.innerHTML = '<td><img style="height:24px;" src="'+img+'"></td><td><a style="color: #2653d9 !important" target="_blank" href="'+url+'">'+rel+'</a></td><td>'+title+'</td><td>'+dur+'</td><td>'+year+'</td><td>'+rate+'</td>';


        table.append(tr);

    }
}



function getMasterID(){
    var masterID = document.querySelector('[class^="id_"]');
    if (masterID) {
        masterID = masterID.innerText;
        masterID = masterID.replace(/\D/g, "");
        
        return masterID;
    }
}


function getTracks(rels) {

    rels.forEach(rel => {

        console.log('connect: ' + rel);

        try {
            fetch(rel)
            .then(response => {
                if (!response.ok) {
                    console.log('err');
                }
                return response.json();
            })
            .then(release => {
                console.log(release);
            })
        }
        catch (err) {
            console.log(err);
        }
        
    });

}


var tracks = [];


function getReleases2() {
    
    var masterID = getMasterID();
    if (masterID) {

        var master = null;

        const xml = new XMLHttpRequest();
        xml.open('GET', 'https://api.discogs.com/masters/'+masterID+'/versions', false);
        xml.setRequestHeader('Authorization', 'Discogs token='+authToken);
        xml.send();

        console.log('Getting Discogs Master release...');

        if (xml.status == 200) {
            master = JSON.parse(xml.responseText);

            console.log('OK');

            var vers = master['versions'];
            vers.forEach(ver => {
                
                console.log('Getting Discogs Releases...');

                xml.open('GET', ver['resource_url'], false);
                xml.setRequestHeader('Authorization', 'Discogs token='+authToken);
                xml.send();

                if (xml.status == 200) {

                    var release = JSON.parse(xml.responseText);
                    console.log('OK');

                    for (let i = 0; i < release['tracklist'].length; i++) {

                        var data = {
                            'u': '',
                            'i': '',
                            'r': '',
                            't': '',
                            'd': '',
                            'y': '',
                            'rating': ''
                        };

                        if (release['uri']) {
                            data['u'] = release['uri'];
                        }
                        if (release['year']) {
                            data['y'] = release['year'];
                        }
                        if (release['community']['rating']) {
                            if (release['community']['rating']['count'] && release['community']['rating']['count'] > 0) {
                                if (release['community']['rating']['average']) {
                                    data['rating'] = '★' + release['community']['rating']['average'] + ' (' + release['community']['rating']['count'] + ')';
                                }
                            }
                        }


                        for (let l = 0; l < release['labels'].length; l++) {
                            if (l < 2) {
                                if (release['labels'][l]['catno']) {
                                    if (release['labels'][l]['catno'] != 'none') {
                                        data['r'] += release['labels'][l]['catno'];
                                    }
                                    else {
                                        data['r'] += release['labels'][l]['name'];
                                    }
                                }
                                if (release['labels'][l+1]) {
                                    data['r'] += ', ';
                                }
                            }
                            else {
                                continue;
                            }
                        }
                        if (release['labels'].length > 2) {
                            data['r'] += '...';
                        }


                        if (release['thumb']) {
                            data['i'] = release['thumb'];
                        }


                        if (release['tracklist'][i]['type_'] == 'track') {
                            var t = release['tracklist'][i]['title'];

                            var alreadyExists = false;
                            tracks.forEach(track => {
                                if (track['t'] == t) {
                                    alreadyExists = true;
                                }
                            });

                            if (alreadyExists) {
                                continue;
                            }
                            else {
                                data['t'] = t;

                                if (release['tracklist'][i]['duration']) {
                                    data['d'] = release['tracklist'][i]['duration'];
                                }

                            }

                        }
                        else {
                            continue;
                        }

                        tracks.push(data);
                    }

                    console.log('Data returned.');


                }

            });

        }

    }
    
}





function createMainButton() {
    var btn = document.createElement('button');
    btn.style.color = 'white';
    btn.style.background = '#0f0f0f';
    btn.style.padding = '4px 25px 4px 25px';
    btn.style.border = 'unset';
    btn.style.borderRadius = '2px';
    btn.style.fontWeight = 'bold';
    btn.innerText = "Show";

    var tlist = document.getElementById('release-tracklist');
    tlist.parentElement.append(btn);

    return btn;

}


(function() {
    'use strict';
    setTimeout(() => {
        
        var table = createTable();
        var btn = createMainButton();
        var btn_clicked = false;

        btn.addEventListener('click', function(){
            
            if (!btn_clicked) {
                btn_clicked = true;

                btn.innerText = 'Please wait...';

                table.style.display = 'table';
                getReleases2();

                tracks.forEach(track => {
                    drawEntry(track['u'], track['i'], track['r'], track['t'], track['d'], track['y'], track['rating']);
                });

            }

        })


    }, 2000);
})();
