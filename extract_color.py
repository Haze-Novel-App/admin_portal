import re
import base64
from PIL import Image
import io

with open('/Users/venkatsai/admin_portal-1/2.svg', 'r') as f:
    content = f.read()

match = re.search(r'data:image/png;base64,([^"]+)', content)
if match:
    img_data = base64.b64decode(match.group(1))
    img = Image.open(io.BytesIO(img_data)).convert('RGB')
    
    colors = img.getcolors(img.size[0] * img.size[1])
    colors.sort(key=lambda x: sum(x[1])) # sort by brightness
    
    print("Darkest colors:")
    for count, (r, g, b) in colors[:10]:
        print(f"#{r:02x}{g:02x}{b:02x} - count: {count}")
        
    colors.sort(key=lambda x: abs(x[1][0]-x[1][1]) + abs(x[1][1]-x[1][2]))
    print("Most colorful colors:")
    for count, (r, g, b) in colors[-10:]:
        print(f"#{r:02x}{g:02x}{b:02x} - count: {count}")
