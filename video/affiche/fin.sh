# sh fin.sh <sortie.mp4> : 60 images calculées par seconde, fondues deux à deux en 30 (flou de mouvement), son à -14 LUFS
ffmpeg -v error -y -i mix.wav -af "loudnorm=I=-14:TP=-1.5:LRA=11,aresample=192000,alimiter=limit=0.8:attack=2:release=60:level=disabled,aresample=48000" -c:a aac -b:a 256k mix.m4a
ffmpeg -v error -y -framerate 60 -i out/%04d.jpg -i mix.m4a -c:v libx264 -preset medium -crf 16 -maxrate 18M -bufsize 30M -vf "tmix=frames=2,framestep=2,scale=in_range=pc:out_range=tv:out_color_matrix=bt709,format=yuv420p" -r 30 -colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv -c:a copy -shortest -movflags +faststart $1
ffprobe -v error -show_entries stream=codec_name,width,height,nb_frames:format=duration,size -of csv=p=0 $1
