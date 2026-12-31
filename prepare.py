"""Convert the Earth Lab Cold Springs teaching archive to a co-registered grid.
Usage: python prepare.py path/to/cold-springs-fire.zip > landsat.json
Requires numpy and Pillow built with TIFF support.
"""
import io, json, sys, zipfile
from PIL import Image
import numpy as np

def extract(archive):
    def band(day, suffix):
        [file] = [name for name in archive.namelist() if '/crop/' in name and
                  day in name and name.endswith('_'+suffix+'_crop.tif')]
        im = Image.open(io.BytesIO(archive.read(file)))
        assert im.size == (246,177)
        assert im.tag_v2[33550][:2] == (30,30)
        assert im.tag_v2[33922][3:5] == (455655,4428465)
        assert 32613 in im.tag_v2[34735]
        return np.asarray(im).astype(int)
    data = dict(width=246, height=177, metres=30)
    for key, day in [('a','20160707'),('b','20160723')]:
        red, nir, qa, sat = [band(day,k) for k in ['sr_band4','sr_band5','pixel_qa','radsat_qa']]
        good = (qa==322) & (sat==0) & (red>=0) & (nir>=0) & (red+nir>0)
        for tag, grid in [('Red',red),('Nir',nir)]:
            data[key+tag] = np.where(good,grid,-1).ravel().tolist()
    return data

if __name__ == '__main__':
    with zipfile.ZipFile(sys.argv[1]) as z:
        print(json.dumps(extract(z),separators=(',',':')))

