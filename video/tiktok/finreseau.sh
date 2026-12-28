cd /tmp/claude-0/s/286906521929/scratchpad/ph; export NODE_PATH=$(npm root -g); rm -rf out
node cap.cjs all 4 && ffmpeg -v error -y -framerate 30 -i out/%04d.jpg -i mix.m4a -c:v libx264 -preset medium -crf 15 -maxrate 18M -bufsize 30M -vf "scale=in_range=pc:out_range=tv:out_color_matrix=bt709,format=yuv420p" -colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv -c:a copy -t 16.4 -movflags +faststart 10-10-tiktok-nouveau-reseau.mp4
ffprobe -v error -show_entries stream=codec_name,width,height,nb_frames:format=duration,size -of csv=p=0 10-10-tiktok-nouveau-reseau.mp4
