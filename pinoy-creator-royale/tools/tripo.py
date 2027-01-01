"""Prepare an original fighter asset. No API call unless explicitly requested."""
import argparse
import asyncio
import json
import os
from pathlib import Path
import subprocess

ROOT = Path(__file__).resolve().parents[1]
def roster():
    code = """const {FIGHTERS,STYLES}=require('./combat.js');
    console.log(JSON.stringify(FIGHTERS.map(f=>({...f,...STYLES[f.id]}))))"""
    return {f['key']: f for f in json.loads(subprocess.check_output(['node','-e',code],cwd=ROOT))}

def describe(f):
    hair = {'tail':'high ponytail','curls':'short curls','bun':'gray-streaked bun','part':'side part',
            'shave':'shaved head','swoop':'swept hair','cans':'headphones'}.get(f['hairdo'],f['hairdo'])
    gear = {'specs':'eyeglasses','cans':'headphones','hoops':'hoop earrings'}.get(f['gear'],f['gear'])
    build = 'broad' if f['build']>1.09 else 'lean' if f['build']<.98 else 'athletic'
    return (f"One original Filipino adult {f['gender']}, {build} {f['role']}, full body in relaxed A-pose, "
            f"realistic human proportions, expressive face, skin {f['skin']}, {hair} {f['hair']}, "
            f"{gear}, {f['fit']} outfit {f['color']} with embroidered Philippine sun trim {f['accent']}, "
            f"training pants {f['pants']}, sneakers. Painted arcade realism, separate fingers, "
            "rig-friendly silhouette, no celebrity likeness, branding, text, props or base.")

async def run(args,prompt):
    from tripo3d import TripoClient
    async with TripoClient() as client:
        task_id=args.resume or await client.text_to_model(prompt=prompt,face_limit=20000,
                                                          texture=True,pbr=True,compress=False)
        print('Resume with --resume',task_id,flush=True)
        task=await client.wait_for_task(task_id,timeout=900)
        dest=Path.home()/'BardagulanExports'/args.key/task_id
        dest.mkdir(exist_ok=True,parents=True)
        paths=await client.download_task_models(task,str(dest))
        if not paths.get('model'):
            raise RuntimeError('Model unavailable. Check task and resume without resubmitting.')
        print(paths['model'])

if __name__=='__main__':
    fighters=roster()
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('key',choices=list(fighters))
    group=parser.add_mutually_exclusive_group()
    group.add_argument('--generate',action='store_true',help='Submit one task using Tripo credits')
    group.add_argument('--resume',metavar='TASK_ID')
    args=parser.parse_args()
    prompt=describe(fighters[args.key])
    print(prompt)
    if args.generate or args.resume:
        if not os.getenv('TRIPO_API_KEY'):
            parser.error('Set TRIPO_API_KEY in your private environment.')
        if args.resume and not args.resume.replace('-','').isalnum():
            parser.error('Invalid task ID')
        asyncio.run(run(args,prompt))
